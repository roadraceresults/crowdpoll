# Overview: `specs/20261120-175903-COLOR-CONTRAST`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261120-175903-COLOR-CONTRAST` |
| Tweak file created | 2026-11-21 01:05 |
| Last updated | 2026-11-28 20:50 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below.

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Snapshot Each Tweak For Comparison  
[X] Resolved  

**Trial and Error with no intermediate tests**  
This feature is going to require many iterating through many tweaks of trial-and-error with color adjustments and may even redesigning soem UI controls and placement.  
As we do this T&E process will postpone the tests until we deem the feature complete.  
There is no point runn ing tests on something that may change.  
Lately, the time spent on tests is growing significantly.  
Before running any tests, asks the developer. We will soon put this principal in the constitution.md file.  

----------------------------------------

To help with comparing the appearance of TweakN with the previous TweakN-1,  
implement a way to select a Tweak by number (n) so that the developer can easily switch between different iterations for comparison.  
It can be done with switches in the code, but that cold get confusing.  
Or it could be done using commits to record a specific Tweak iteration.  
In this case the commits could be pushed to a remote repository, allowing the agent to easily switch between different Tweak iterations by checking out the corresponding commit that the developer has requrested.  
But those are just ideas we had.  
It is definitely better if you pursue whichever method you feel is the best overall.  

Before we start the iterating, we can record the current state as TWEAK01. It is the result of the /speckit-implement skill applied to the current feature state.  

### RECOMMENDATION

Record each iteration as a git commit with a tag, and look at any two side by side in two local servers.  
No switches in the code.  

- **`devScripts/tweak.ps1 save <n>`**: commits the whole working tree on `color-scheme` as `TWEAK<nn>: <title>` and tags it `color-contrast-TWEAK<nn>` (local tag; pushing is left to the developer).  
- **`devScripts/tweak.ps1 show <n> [-Port 8081]`**: checks the tag out into its own worktree `C:\crowdPoll\color-scheme-TWEAK<nn>` (detached, read-only use), links `node_modules` to this one, copies the local `launch-dev.ps1` with the port changed, and starts that copy.  
  The current iteration keeps running on 8080 and the chosen one opens on 8081, against the same development database.  
  The sign-in cookie is per host, not per port, so both are signed in.  
- **`devScripts/tweak.ps1 list`** and **`stop <n>`**: list the saved iterations; remove a worktree when done.  
- `.gitignore` gains `!devScripts/tweak.ps1`.  
- TWEAK01 is recorded with `save 1` once this tweak is applied: the state `/speckit-implement` delivered, plus this script.  

Tests: none; a dev script for the developer's eyes has nothing the suite observes, and the tweak asks that no test run without asking.  
Artifacts: `quickstart.md` gains a short "Comparing tweak iterations" section;  
no spec, plan or task change, since nothing the site does changes.  

2026-11-22 00:13

### ACCEPTED RECOMMENDATION

- `devScripts/tweak.ps1` (new): `save <n> "<title>"`, `list`, `show <n> [-Port 8081]`, `stop <n>`, as recommended;  
  tags are `color-contrast-TWEAK<nn>` (`-Prefix` changes it for a later feature).  
- `.gitignore`: `!devScripts/tweak.ps1`.  
- `quickstart.md`: new section "Comparing tweak iterations".  
- TWEAK01 recorded: one commit of the state `/speckit-implement` delivered plus this script, tagged `color-contrast-TWEAK01`.  
  Nothing was pushed.  

Tests: none written, since a developer script has nothing the suite observes;  
none run, as this tweak asks (no `Run Tests` line).  
The script was checked by the PowerShell parser (0 errors) and `list` ran;  
`show` and `stop` are unverified until first used.  
This tweak had no resolution checkbox line, so `[X] Resolved` was added under its heading.  

2026-11-22 00:14

## TWEAK02 Card Lifts On Hover And Touch  
[X] Resolved  
[ ] Run Tests  

To help Poll Card visibility and contrast, there will be an animation that makes it appear the card is elevating slightly, with a handler for:  

Desktop	 
- Mouse enters card → card elevates slightly	    
- Mouse leaves card → card returns to normal

Mobile
- Finger touches card → card elevates slightly
- Finger releases → card returns to normal

### RECOMMENDATION

Lift a grid card (never the maximized one) with one class, set by pointer handlers in `initPollCard` (`src/public/pollCard.js`):  

- a mouse: `pointerenter` adds `is-lifted` to the card's `.card-viewport`, `pointerleave` removes it;  
- a finger or pen: `pointerdown` adds it, `pointerup` and `pointercancel` remove it, so a card the finger starts scrolling drops back at once.  

`src/public/pollCard-m3.css`:  

- `.card-viewport:not(.maximized-card-viewport).is-lifted{ top:-4px; }` (the viewport is already `position:relative`;  
  `top` rather than a transform, so nothing inside the card gets a new containing block);  
- its faces take `box-shadow:var(--md-sys-elevation-3)`;  
  in Dark, where a shadow does not show on the near-black page, the face's border also takes `--md-sys-color-outline`;  
- `transition:top 0.15s ease, box-shadow 0.15s ease`, none under `prefers-reduced-motion: reduce` (the lift itself stays).  

Tests (written, not run): in `tests/client-maximized.test.ts`, a grid card gains `is-lifted` on a mouse `pointerenter` and loses it on `pointerleave`;  
gains it on a touch `pointerdown` and loses it on `pointerup` and on `pointercancel`;  
a maximized card never gains it.  
Artifacts: `COLOR-CONTRAST.md` Techniques gains "a lifted card on hover or touch";  
`tasks.md` gains a Polish task for this tweak.  

2026-11-22 01:54


### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/pollCard.js` (`initPollCard`, "Lift"): pointer handlers toggle `is-lifted` on the card's `.card-viewport`;  
  a mouse lifts it on enter and drops it on leave;  
  a finger or pen lifts it on press and drops it on release or cancel;  
  a maximized card never lifts.  
- `src/public/pollCard-m3.css` (end of file): `top:-4px`, `box-shadow:var(--md-sys-elevation-3)`, the `outline` border in Dark, 0.15s transitions, none under reduced motion.  
- `tests/client-maximized.test.ts`: new block "a grid card lifts while pointed at or pressed", 4 tests (mouse, touch with release and cancel, maximized card, the CSS rules).  
  Tests postponed (Run Tests not ticked);  
  the 4 tests were written and not run, so the tweak is unverified by a run.  
  `npx tsc --noEmit` passes.  
- Artifacts: `COLOR-CONTRAST.md` Techniques item 6;  
  `tasks.md` T038 added.  

2026-11-22 01:55

## TWEAK03 Blue Border Grows With A Glow  
[X] Resolved  
[ ] Run Tests  
As a followup to TWEAK03, 
add the animation that is implemented in the file "specs\20261120-175903-COLOR-CONTRAST\poll-card-hover-demo-full-border-grow.html".
On a Poll Card it is a blue border that grows up to 4 pixkels and the line has a "glow". 

### RECOMMENDATION

Read as a follow-up to TWEAK02 (the lift), since this is TWEAK03.  
Play the demo's border animation whenever a grid card is lifted (`is-lifted`, so mouse and touch alike), on top of the 4 px lift.  

- `src/public/m3-tokens.css`: two new aliases in both scheme blocks, `--card-lift-edge:#2178F5` and `--card-lift-glow:#55A6FF` (the demo's blues);  
  `#2178F5` is 4.1:1 on the Light card and 4.0:1 on the Dark one.  
- `src/public/pollCard-m3.css`: a `::after` on each `.card-face` (the faces are already transformed, so it is placed on the face and turns with it), `inset:-1px` over the card's own border, `border-radius:20px`, no pointer events;  
  on a lifted card it runs `cardEdgeGrow` 1.1s ease-out once: the edge goes from 1 px to 4 px by 70%, holds, and fades by 100%, with a `--card-lift-glow` box-shadow growing from 4 px to 12 px blur and fading with it, as in the demo;  
  under reduced motion, no animation: a steady 4 px edge with a faint glow while lifted.  
- The demo uses an SVG rectangle resized by script;  
  a pseudo-element with a border and a box-shadow draws the same rounded edge with no script or resize observer.  
- All cards animate, open or closed (the demo animates only open ones), as all cards lift in TWEAK02.  

Tests (written, not run): `tests/client-maximized.test.ts` checks the `::after` rule, the keyframes' 1 px and 4 px widths and the reduced-motion rule;  
`COLOR-CONTRAST.md` gains the Required pair `--card-lift-edge` on `--paper-raised` ≥ 3 in both schemes, which `tests/color-contrast.test.ts` then checks.  
Artifacts: `COLOR-CONTRAST.md` Techniques item 6 and its Change log;  
`tasks.md` T039.  

2026-11-22 02:41



### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/m3-tokens.css`: `--card-lift-edge:#2178F5` and `--card-lift-glow:#55A6FF` in the Light and Dark alias blocks.  
- `src/public/pollCard-m3.css` (end of file): `.card-viewport .card-face::after` and `@keyframes cardEdgeGrow` (1 px → 4 px by 70%, held, faded by 100%, with a glow growing to 12 px);  
  it runs once each time a grid card lifts;  
  under reduced motion, a steady 4 px edge and faint glow while lifted.  
- `tests/client-maximized.test.ts`: new block "a lifted card's edge grows with a glow", 3 tests.  
  `COLOR-CONTRAST.md`: new Required pair `--card-lift-edge` on `--paper-raised` ≥ 3, both schemes, which adds 2 checks to `tests/color-contrast.test.ts`.  
  Tests postponed (Run Tests not ticked);  
  all were written and not run, so the tweak is unverified by a run.  
  `npx tsc --noEmit` passes.  
- Artifacts: `COLOR-CONTRAST.md` (Required pair, Techniques item 6, Change log row);  
  `tasks.md` T039 added.  

2026-11-22 02:42

## TWEAK04 Border Steps Down After Growing  
[X] Resolved  
[ ] Run Tests  
This new HTML file:
"specs\20261120-175903-COLOR-CONTRAST\poll-card-hover-demo-step-down.html"  
has an update where the line thickness goes from 4,3,2,1,0 after it reaches the max width of 4.

### RECOMMENDATION

Take the new demo's timing and keyframes into `cardEdgeGrow` (`src/public/pollCard-m3.css`), replacing TWEAK03's:  

- 1.5s `ease-in-out` (was 1.1s `ease-out`);  
- the edge grows from 1 px to 4 px by 40%, holds to 55%, then steps to 3 px (55%–69%), 2 px (69%–83%) and 1 px (83%–97%), and disappears by 100%;  
- the glow follows the steps: 12 px at 50% strength, then 10 px at 42%, 7 px at 32% and 4 px at 18%, and fades with the edge.  

The steps are hard (each width starts at the demo's `.01%` keyframe), as in the demo.  
Reduced motion is unchanged: a steady 4 px edge while lifted.  

Tests (written, not run): `tests/client-maximized.test.ts`, the keyframe test now expects 1.5s `ease-in-out`, 4 px at 40% and 55%, 3 px at 55.01%, 2 px at 69.01%, 1 px at 83.01% and `opacity:0` at 100%.  
Artifacts: `COLOR-CONTRAST.md` Techniques item 6 (the steps);  
`tasks.md` T040.  

2026-11-22 02:48


### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/pollCard-m3.css`: `cardEdgeGrow` now runs 1.5s `ease-in-out`;  
  4 px at 40%–55%, then hard steps to 3 px, 2 px and 1 px, gone at 100%;  
  the glow steps down with it (12/10/7/4 px at 50/42/32/18%).  
  Reduced motion unchanged.  
- `tests/client-maximized.test.ts`: the keyframe test now expects 1.5s `ease-in-out` and the 4, 3, 2 and 1 px steps.  
  Tests postponed (Run Tests not ticked);  
  the updated test was not run, so the tweak is unverified by a run.  
  `npx tsc --noEmit` passes.  
- Artifacts: `COLOR-CONTRAST.md` Techniques item 6;  
  `tasks.md` T040 added.  

2026-11-22 02:49

## TWEAK05 Closed Poll Card Comes Into View And Lifts  
[X] Resolved  
[ ] Run Tests  
When a Poll is in Maximized view and the user clicks  
and button or icon that brings htme back to a Home Page tab that has the the same Poll on it,  
the card will be scrolled into view and the Poll Card animation will play for that Poll.


### RECOMMENDATION

- **Recommendation**: when a maximized poll goes back to its tab's grid, bring its card into view and replay the lift.  
  - Which closes: every one that returns to the same tab, all through `restore` in `src/public/tabs.js`: the card's Minimize icon, the back arrow, Escape, the browser's Back, and choosing the tab that is already showing.  
    Choosing a different tab is not included: that tab's grid loads its own list later, and the card there is another card.  
  - Into view: after the page goes back to where it was, the card is scrolled only as far as needed to show it whole (`scrollIntoView({ block: "nearest" })`), below the fixed header and tab bar (`scroll-margin-top` on `.card-viewport` in `src/public/pollCard-m3.css`).  
    It matters most for a linked or kept card, which returns first in the grid, away from where the page was.  
  - The animation: a new `replayLift()` on the card (`src/public/pollCard.js`) lifts it and restarts the blue edge, then drops it after 1.5 s, when the edge has gone, unless a mouse is over it.  
    Under reduced motion the card lifts with its steady 4 px edge for those 1.5 s.  
  - Tests in `tests/client-maximized.test.ts`: the Minimize icon and the back arrow each bring the card into view and lift it, it drops after 1.5 s, and choosing another tab does neither; written, not run.  
  - Artifacts: `COLOR-CONTRAST.md` Techniques item 6 and `tasks.md` T041.  

### ACCEPTED RECOMMENDATION

Accepted automatically 2026-11-22 09:25 (the only recommendation).  

- `src/public/pollCard.js`: `replayLift()` lifts the card and restarts its edge, then drops it after 1.5 s unless a mouse is over it;
  it is on the card's API.  
- `src/public/tabs.js`: `restore`, when the card returns to its own tab's grid, calls `revealCard` (`scrollIntoView({ block: "nearest" })`) and `replayLift()` before focusing the card;
  a quiet close (another tab chosen, a sign-in change) does neither.  
- `src/public/pollCard-m3.css`: `.card-viewport` takes `scroll-margin-top:calc(var(--fixed-chrome-height, 0px) + 8px)`, so a revealed card sits below the fixed header.  
- `tests/client-maximized.test.ts`: new describe "a card closed from the maximized view comes into view and lifts", 5 tests;
  written, not run (Run Tests not ticked); `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Techniques item 6 and `tasks.md` T041 updated.  

## TWEAK06 Describe The Background Gradient  
[X] Resolved  
[ ] Run Tests  
Please describe the gradient that is used on the background of the site from left to right edge.  
What variables do we have to work with for customizing the gradient?  


### RECOMMENDATION

The background is not a left-to-right gradient.  
It is the flat page colour `--paper` with two faint radial glows over it, drawn by `.page-decor` (`src/public/tabs.css` lines 33–38; a copy for the card demo page is in `src/public/pollCard.css`).  
`.page-decor` is `position:fixed`, so the glows stay put while the page scrolls.  

- **Glow 1, top left**: `radial-gradient(600px 400px at 12% 8%, rgba(61,90,70,0.06), transparent 60%)`.  
  - Moss green `#3D5A46` at 6% opacity, centred 12% from the left edge and 8% from the top.  
  - It fades to nothing 360 px to each side of that centre and 240 px above and below it.  
- **Glow 2, bottom right**: `radial-gradient(500px 380px at 90% 95%, rgba(232,163,61,0.08), transparent 60%)`.  
  - Amber `#E8A33D` at 8% opacity, centred 90% from the left edge and 95% from the top.  
  - It fades to nothing 300 px to each side and 228 px above and below.  
- **Left to right**: a faint green tint near the top left, plain `--paper` across the middle, and a faint amber tint near the bottom right.  
  The fixed header and tab bar are painted flat `--paper` (`header-fixed-m3.css`), so they cover the top of the green glow.  
- **Dark**: the same two rules apply; on the near-black `--paper` (`#0A0E0B`) at 6% and 8% they are close to invisible.  

**Variables to work with**:  
only `--paper`, the base colour, set per scheme in the alias blocks of `src/public/m3-tokens.css` (`#E5EAE2` Light, `#0A0E0B` Dark).  
The glows' colours, strengths, sizes and positions are literal values; there are no custom properties for them.  

- **Recommendation**: leave the code as it is; this tweak is a question, answered above.  
  To make the gradient adjustable, add a tweak asking for it.  
  For example, give it variables such as `--page-glow-1`, `--page-glow-2` and their strengths, set per scheme in `m3-tokens.css`.  

### ACCEPTED RECOMMENDATION

Accepted by "Tweak" 2026-11-22 10:50.  
Taken as the variables the recommendation offered, rather than leaving the code as it is, since "Tweak" asks for an implementation.  
Today's values are kept, so the page looks the same.  

- `src/public/m3-tokens.css`:
  - in both alias blocks, 
`--page-glow-1-color:#3D5A46`
`--page-glow-1-strength:6%`
`--page-glow-2-color:#E8A33D`
`--page-glow-2-strength:8%`
    change these per scheme;  
  
  - in a shared `:root`, 
`--page-glow-1-size:600px 400px`
`--page-glow-1-at:12% 8%`
`--page-glow-2-size:500px 380px`
`--page-glow-2-at:90% 95%`

  - `:root .page-decor` 
  draws the two radial gradients from them 
  (`color-mix` for the strength).  

It needs `:root` to beat the legacy 
`.page-decor` in `tabs.css`, 
which loads after 
`m3-tokens.css` 
and is left unedited.  

- `tests/m3-assets.test.ts`: 
one test for the tokens in both schemes and the rule;
written, not run (Run Tests not ticked); `npx tsc --noEmit` passes.  

- `COLOR-CONTRAST.md`: Techniques item 7 and a Change log row; `tasks.md` T042.  

## TWEAK07 Header And Tab Bar Colour Levers  
[X] Resolved  
[ ] Run Tests  
We are using the implementation from TWEAK06 to experiment with the background. 
Thanks
Can you offer similar "buttons a levers" to experiment wiith the colors in the header of the Home page, including the Tab Bar?


### RECOMMENDATION

- **Recommendation**: give the header and the Tab Bar their own colour tokens, the same way TWEAK06 did for the background.  
  - Each token is set in both alias blocks of `src/public/m3-tokens.css`, 
  so Light and Dark can be tuned apart.  
    Each starts as today's colour (a `var()` to the role it uses now), so nothing changes until a value is edited.  
  - Header: 
`--header-background`, 
`--header-divider` (the line under the header on pages without a Tab Bar), 
`--header-text` (search icon, typed search text, the user's name), 
`--header-link` (the nav link and the outlined button), 
`--header-button` / `--on-header-button` (the filled button) and 
`--header-search-background`.  

   - Tab Bar: 
`--tab-bar-background`, 
`--tab-bar-divider`, 
`--tab-text`, 
`--tab-active-text`, 
`--tab-indicator`, 
`--tab-refresh-background` and 
`--tab-refresh-icon`.  

- Wired in 
`src/public/header-fixed-m3.css` and 
`src/public/header-tab-bar-m3.css`.  
    The header applies to every page, so the header tokens change it everywhere; the Tab Bar is on Home only.  
  - Colours only (`#RRGGBB` or a `var()`), so `tests/color-contrast.test.ts` can keep checking them.  
    The two Tab Bar rows of `COLOR-CONTRAST.md` 
move to the new tokens (
    `--tab-text` and 
    `--tab-active-text` 
on 
    `--tab-bar-background`  ), 
and a `--header-text` row is added.  

  - The tests that pin today's declarations (`tests/header-fixed-sheet.test.ts`, `tests/phone-sheets.test.ts`) follow, and a new one checks the tokens in both schemes; written, not run.  

### ACCEPTED RECOMMENDATION

Accepted automatically 2026-11-23 04:29 (the only recommendation).  
Every token starts as the role it replaced, so the header and Tab Bar look the same until a value is edited.  

- `src/public/m3-tokens.css`: the fourteen `--header-*` and `--tab-*` tokens in both alias blocks, after the page-glow tokens, each with a comment naming what it colours.  
- `src/public/header-fixed-m3.css`: the header and the Tab Bar each paint their own background (`--header-background`, `--tab-bar-background`), out to both edges;
  the line under the header takes `--header-divider`, and the strip under the Tab Bar on narrow screens takes `--tab-bar-background`.  
- `src/public/header-tab-bar-m3.css`: tabs, underline, divider, Refresh button, search field, search icon and text, nav link, both header buttons and the user's name read the tokens;
  a tab icon's inner fill takes `--tab-bar-background` in the Tab Bar only.  
- `src/public/single-column-m3.css`: the narrow-screen tab menu button takes `--tab-text`.  
- The maximized card's extras tabs keep their own roles: they sit on the card, not the Tab Bar.  
- `COLOR-CONTRAST.md`: the two Tab Bar Required pairs now name the tokens, with rows added for the underline and the header's text, link and filled button;
  Techniques item 8 and a Change log row.  
- Tests: one new in `tests/m3-assets.test.ts`;
  `tests/header-fixed-sheet.test.ts` and `tests/phone-sheets.test.ts` now expect the tokens;
  written, not run (Run Tests not ticked); `npx tsc --noEmit` passes.  
- `tasks.md` T043.  

## TWEAK08 Two Horizontal Header Glows  
[X] Resolved  
[ ] Run Tests  
We want to add 2 horizontal linear gradients to the header.

The levers and knows should be:

--header-glow-left-size
--header-glow-left-at
--header-glow-left-color
--header-glow-left-strength

--header-glow-right-size
--header-glow-right-at
--header-glow-right-color
--header-glow-right-strength

### RECOMMENDATION

- **Recommendation**: paint two horizontal glows over the header's background, one from each edge of the window, drawn from the eight tokens named.  
  - Per scheme, in both alias blocks of `src/public/m3-tokens.css`:
`--header-glow-left-color`, `--header-glow-left-strength`, `--header-glow-right-color`, `--header-glow-right-strength`, as the page glows do.  
  - Shared, in the `:root` block beside the page-glow sizes:
`--header-glow-left-at`, `--header-glow-left-size`, `--header-glow-right-at`, `--header-glow-right-size`.  
  - Each glow is a `linear-gradient` running inward from its own edge:
full strength from that edge to `at`, then fading to nothing over `size` (both lengths or percentages of the window's width).  
    `strength` is how much of `color` is mixed in (`color-mix`, as the page glows do);
`0%` turns that glow off.  
  - Starting values: moss on the left and amber on the right, as the page glows, at `0%` and fading over `40%`, `12%` strong in Light and `10%` in Dark.  
- Drawn in `src/public/header-fixed-m3.css` by a `#site-header::before` layer the width of the window, beneath the header's content and above its background, so `--header-background` still sets the colour under it.  
  - It ignores the pointer, and it is in the header only, not the Tab Bar.  
  - It is decoration, not a Required pair: `--header-text` and the others are still checked against `--header-background`.  
- A new test in `tests/m3-assets.test.ts` checks the tokens in both schemes and the rule;
written, not run.  

### ACCEPTED RECOMMENDATION

Accepted automatically 2026-11-23 11:45 (the only recommendation).  

- `src/public/m3-tokens.css`: `--header-glow-left-color`, `-strength` and `--header-glow-right-color`, `-strength` in both alias blocks (Light moss `#3D5A46` and amber `#E8A33D` at 12%;
  Dark `#94D5A8` and `#FFB956` at 10%);
  `--header-glow-left-at`, `-size` and `--header-glow-right-at`, `-size` (`0%`, `40%`) in the shared `:root` block beside the page-glow sizes, each with a comment.  
- `src/public/header-fixed-m3.css`: `#site-header::before`, the width of the window, beneath the header's content and above `--header-background`, ignoring the pointer, draws the two `linear-gradient`s.  
- The Tab Bar is untouched;
  the glows are not a Required pair.  
- `COLOR-CONTRAST.md`: Techniques item 9 and a Change log row;
  `tasks.md` T044.  
- Test: one new in `tests/m3-assets.test.ts`;
  written, not run (Run Tests not ticked);
  `npx tsc --noEmit` passes.  

## TWEAK09 Header Glows Span The Tab Bar  
[X] Resolved  
[ ] Run Tests  

In TWEAK08, we requested the linear gradients in the header.  
It was our mistake to consider the tab bar as not part of the header.  
Please make the gradient apply to the entire header, including the tab bar.  

See this screenshot to see how the tab bar does not have the gradient:
![alt text](image.png)
### RECOMMENDATION

- **Recommendation**: draw the same two glows over the Tab Bar, so header and Tab Bar read as one band.  
  - The header and the Tab Bar are separate fixed bars, the header above;
    a layer reaching down from the header would cover the tabs, so each bar draws the glows itself.  
    The glows run across the window's width only, so the two halves meet without a seam.  
  - Both gradients become one token, `--header-glows`, in the shared `:root` block of `src/public/m3-tokens.css`;
    the eight TWEAK08 levers are unchanged and still drive it.  
  - In `src/public/header-fixed-m3.css`: the header's layer reads `--header-glows`;
    the Tab Bar's full-width line (`.tab-bar-wrap::after`) grows to the bar's full height beneath the tabs, drawing the glows with the line on top at its foot;
    the strip under the Tab Bar on narrow screens draws them over `--tab-bar-background`.  
  - Tests in `tests/m3-assets.test.ts` and `tests/header-fixed-sheet.test.ts` follow;
    written, not run.  

### ACCEPTED RECOMMENDATION

Accepted automatically 2026-11-23 11:55 (the only recommendation).  

- `src/public/m3-tokens.css`: `--header-glows`, both gradients, after the header-glow sizes.  
- `src/public/header-fixed-m3.css`: `#site-header::before` reads `--header-glows`;
  a new `.tab-bar-wrap::after` rule (top to bottom, beneath the tabs, ignoring the pointer) draws the Tab Bar's line over the glows;
  the narrow-screen strip draws the glows over `--tab-bar-background`.  
- Tests: `tests/m3-assets.test.ts` (the TWEAK08 test now follows the glows through the Tab Bar);
  `tests/header-fixed-sheet.test.ts` (a new test for the two layers, the strip's background, and two assertions left behind by TWEAK07 brought up to date);
  written, not run (Run Tests not ticked);
  `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Techniques item 9;
  `tasks.md` T045.  

## TWEAK10 Header Search Field Missing  
[X] Resolved  
[ ] Run Tests  

We just noticed that the Search field in the header no longer appears.  


### RECOMMENDATION

- **Recommendation**: keep the header's glow layer inside the header's measured width.  
  - Cause: `src/public/headerFit.js` hides the Search field (`data-header-fit="no-search"`) whenever the header's `scrollWidth` exceeds its `clientWidth`.  
    TWEAK08's glow layer, `#site-header::before`, was absolutely positioned and `100vw` wide, wider than the header's column, so every header measured as overflowing.  
  - Fix, in `src/public/header-fixed-m3.css`: the layer becomes `position:fixed`, from the window's left edge to its right, as tall as the header (`--fixed-chrome-height-header`, which `fixedChrome.js` sets on every page).  
    A fixed layer belongs to the window, so it no longer adds to the header's scroll width;
    it is drawn exactly as before, beneath the header's content.  
  - `headerFit.js` is unchanged.  
  - Tests in `tests/header-fixed-sheet.test.ts` and `tests/m3-assets.test.ts` follow;
    written, not run.  

### ACCEPTED RECOMMENDATION

Accepted automatically 2026-11-23 12:07 (the only recommendation).  

- `src/public/header-fixed-m3.css`: `#site-header::before` is `position:fixed; top:0; left:0; right:0; height:var(--fixed-chrome-height-header,0px)`, replacing `left:50%; width:100vw; transform`.  
- Tests: `tests/header-fixed-sheet.test.ts` pins the new rule and adds a test that the layer stays fixed and never `100vw` wide;
  `tests/m3-assets.test.ts` expects `position:fixed`;
  written, not run (Run Tests not ticked);
  `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Techniques item 9;
  `tasks.md` T046.  

## TWEAK11 Transparent Wordmark And Circled Tab Icons  
[X] Resolved  
[ ] Run Tests  

Make the brand-wordmark in the header have a transparent background.  

Tweak the Home icon inthe tab bar so that it is in a circle, just like most of the other icons in the tab bar.  

The other two icons that aren't in a circle are the "watching" and "search" icons.  
Please place them in a circle as well.

![alt text](image-1.png)

### RECOMMENDATION

- **Recommendation**: hide the wordmark's white ground with one CSS rule, and draw the three icons in the same circle as the others.  
  - Wordmark: the logo SVG in `src/public/app.js` is a trace whose letters already have their holes cut out;
    a white shape behind them and white shapes over the holes paint the ground.  
    The Dark scheme already makes those light fills transparent;
    a new rule in `src/public/header-tab-bar-m3.css` does the same for `.brand-wordmark` in both schemes, so the header's background and glows show through.  
    The SVG itself, and the square logo beside it, are unchanged.  
  - Icons, in `src/public/index.html`: Home, Watching and Search each get the `#8093a7` disc the other tab icons use (drawn in the tab's text colour), with their own glyph scaled to about 60% inside it.  
    The glyph is drawn in `color="#e8edf2"`, which new rules map to `--tab-bar-background` in the Tab Bar (and `--paper` elsewhere), as the other icons' light fills are;
    the Watching eye is still the shared `#watching-eye` symbol, so the cards' eye is unchanged.  
  - Trending's arrow is the only tab icon left without a circle (not named in this tweak).  
  - Tests in `tests/tab-bar-assets.test.ts`;
    written, not run.  

### ACCEPTED RECOMMENDATION

Accepted automatically 2026-11-23 12:18 (the only recommendation).  

- `src/public/header-tab-bar-m3.css`: `.brand-wordmark`'s six light fills are `transparent`;
  `[color="#e8edf2"]` maps to `--paper`, and to `--tab-bar-background` in the Tab Bar;
  the section 8 comment names the change.  
- `src/public/index.html`: the Home, Watching and Search icons are each a `#8093a7` circle with the glyph in a scaled group (Home and Search strokes 2.6 before scaling, the eye at 66%).  
- Tests: two new in `tests/tab-bar-assets.test.ts`;
  the existing Search and Watching tests still hold (same glass parts, `stroke="currentColor"`, `#watching-eye`);
  written, not run (Run Tests not ticked);
  `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Techniques item 8;
  `tasks.md` T047.  

## TWEAK12 Solid Larger Home House  
[X] Resolved  
[ ] Run Tests  
A further change to the Home icon.  
Please make the "Housee" solid white. And make the House 25% larger within the circle.


### RECOMMENDATION

- **Recommendation**: redraw the Home icon's house as one solid shape, 25% larger, in `src/public/index.html`.  
  - The outline strokes become a single filled house (roof and walls) with the door cut through, so the circle shows in the doorway.  
  - Scale goes from `0.6` to `0.75` of the circle (25% larger);
    the house's corners stay inside the circle.  
  - "White" is the circle icons' light colour, `#e8edf2` in the markup, which the Tab Bar draws in `--tab-bar-background` (white in Light today), as the other icons' glyphs are;
    in Dark it is the dark Tab Bar colour, like theirs.  
  - The test in `tests/tab-bar-assets.test.ts` follows;
    written, not run.  

### ACCEPTED RECOMMENDATION

Accepted automatically 2026-11-23 12:28 (the only recommendation).  

- `src/public/index.html`: the Home icon's glyph is `<path fill-rule="evenodd" d="M12 3 21 10.5H19V20H5V10.5H3ZM10 20V14H14V20Z">`, filled and edged (`stroke-width` 1, round joins) in `currentColor` from `color="#e8edf2"`, at `scale(0.75)`.  
- `tests/tab-bar-assets.test.ts`: the circled-icons test checks the solid house and its scale;
  written, not run (Run Tests not ticked);
  `npx tsc --noEmit` passes.  
- `tasks.md` T048.  

## TWEAK13 Search Fields Bordered Like Cards  
[X] Resolved  
[ ] Run Tests  

Add a border to the Search field, both in the header and in the Search tab. 
Make the border the same a that on the Poll Card on the Home page.   

### RECOMMENDATION

- **Recommendation**: give both Search fields the poll card's border, `1px solid var(--line)`.  
  - A card's border is `1px solid var(--line)` (`.card-face` in `src/public/pollCard.css`);
    `--line` is set per scheme in `src/public/m3-tokens.css` (`#A3ABA2` Light, `#4A524B` Dark), so the fields follow it in both schemes and with any later change to it.  
  - Header: `.header-search` in `src/public/header-tab-bar-m3.css` has `border:0`, focused or not;
    both become `1px solid var(--line)`.  
    Its height stays 40px (`border-box`).  
  - Search tab: `.search-tab-form` in `src/public/single-column-m3.css` has `1px solid var(--md-sys-color-outline-variant)`;
    it becomes `var(--line)`.  
  - Each keeps its own shape (the header's pill, the tab's rounded field);
    only the border matches.  
  - A test in `tests/m3-assets.test.ts`;
    written, not run.  

### ACCEPTED RECOMMENDATION

Accepted automatically 2026-11-23 12:33 (the only recommendation).  

- `src/public/header-tab-bar-m3.css`: `.header-search, .header-search:focus-within` take `border:1px solid var(--line)`.  
- `src/public/single-column-m3.css`: `.search-tab-form` takes `border:1px solid var(--line)`.  
- `tests/m3-assets.test.ts`: one new test that both fields carry the card's border;
  written, not run (Run Tests not ticked);
  `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Techniques item 8;
  `tasks.md` T049.  

## TWEAK14 Bar Track Colour Relative To Its Fill  
[X] Resolved  
[ ] Run Tests  

Regarding the background color of a bar on the Poll Card:  
is there CSS percentage value that defines the background color relative to the foreground color?

### RECOMMENDATION

**Answer**: no, not in CSS.  
The track (the bar's background) is worked out in `src/public/pollCard.js` and handed to the CSS as a finished colour.  

- `trackOn()` mixes the bar's fill colour into the card colour (`#FFFFFF` in Light, `#1C211D` in Dark).  
  - It starts at 90% card and 10% fill in Light (`RESULTS_TRACK_TINT = 0.9`), and 80% card and 20% fill in Dark (`RESULTS_DARK_TRACK_TINT = 0.8`).  
  - If that track does not stand 1.5:1 apart from the card (`RESULTS_TRACK_TARGET_CONTRAST`), it takes 5% less card (`RESULTS_TRACK_TINT_STEP`) and tries again, until it does.  
- The result is set on each row as `--bar-track` and `--bar-track-dark`;
  `src/public/pollCard-m3.css` only uses it (`.result-row{ background:var(--bar-track, var(--track)); }`).  
- So the percentage lives in those two JavaScript constants, as a maximum share of card colour, and the 1.5:1 rule can lower it per colour.  

- **Recommendation** (only if you want a lever, as for the background and header): add two tokens to `src/public/m3-tokens.css`, `--bar-track-tint` per scheme (`90%` Light, `80%` Dark), which `pollCard.js` reads as its starting share of card colour in place of the two constants.  
  - The 1.5:1 rule stays, so a track never fades into the card;
    lowering the value makes every track deeper.  
  - Tests in `tests/client-*` and `tests/color-contrast.test.ts` follow;
    written, not run.  

Type or Say "Tweak" to add the lever;
"I resolved it" (or "Accept as-is") to close this tweak with the answer only.  

### ACCEPTED RECOMMENDATION

Accepted by "Tweak" 2026-11-23 12:46 (the lever).  
Light and Dark are set as two tokens in the shared `:root`, not one per scheme, because `pollCard.js` works out both schemes' bar colours together, once, when the page loads.  

- `src/public/m3-tokens.css`: 

`--bar-track-tint:90%` (Light) and 
`--bar-track-tint-dark:80%` (Dark), 
after the header-glow sizes, with a comment.   

- `src/public/pollCard.js`: `trackTintFromCss()` reads them as the most card colour a track may hold;
  a missing or out-of-range value falls back to `RESULTS_TRACK_TINT` / `RESULTS_DARK_TRACK_TINT`, unchanged;
  `barTrackTints()` reports what was read.  
  - The 1.5:1 rule still lowers the share per colour, 5% at a time.  
  - The value is read once per page load: edit the file and reload, a live change in the browser's tools is not picked up.  
- `tests/color-contrast.test.ts`: the bars are derived with the tokens' values (and the test stops if `pollCard.js` did not read them), so a lower or higher tint is checked for every colour, track 1.5:1 and its text 7:1;
  written, not run (Run Tests not ticked);
  `npx tsc --noEmit` passes.  
- The client suites load no tokens, so they keep the default 90% and 80% they expect.  
- `COLOR-CONTRAST.md` Result colours, Track;
  `tasks.md` T050.  

## TWEAK15 Bar Fill Stands Out From Its Track  
[X] Resolved  
[ ] Run Tests  

A further clarification to the previous TWEAK14...
The issue is that the color of bars that have 0%, and the right portion of a bar that has a bar greater than 0%,  
isn't different enought from the main bar color,   
so that it isn't visually obvious which bars have a vote percentage.  
Particuilarly when the poll has many bars.  

See this screenshot for an example:  
![alt text](image-2.png)

What would I tweak to try to get the main bar color to stand out more?
### RECOMMENDATION

**Why TWEAK14's lever does not help here**: the track is as pale as `--bar-track-tint` allows only while it still stands 1.5:1 from the card (`RESULTS_TRACK_TARGET_CONTRAST` in `src/public/pollCard.js`, a house rule in `COLOR-CONTRAST.md`).  
For all 14 palette colours that 1.5:1 floor is what decides the track: computed at 90%, 95% and 100% the tracks are identical (e.g. `#0695F5` → `#9BD5FB`, `#000000` → `#CCCCCC`).  
So the track's depth is set by the 1.5:1 rule, and raising the tint changes nothing.  
Today the fill stands only about 2:1 from its own track (lowest 2.01 in Light, 1.91 in Dark).  

- **Recommendation A** _(recommended)_: make the track's contrast with the card a lever, `--bar-track-contrast` (and `--bar-track-contrast-dark`) in `src/public/m3-tokens.css`, read once by `pollCard.js` like the tint, default `1.5`.  
  - Lower it to make tracks paler and fills stand out;
    computed for the palette in Light (fill against its own track, lowest):  
    - `1.5` → 2.01 (today), tracks like `#9BD5FB`, `#CCCCCC`;  
    - `1.3` → 2.30, tracks like `#C1E5FD`, `#D9D9D9`;  
    - `1.2` → 2.45, tracks like `#CDEAFD`, `#E6E6E6`;  
    - `1.1` → 2.74, tracks like `#E6F4FE`, `#E6E6E6`;
      at this level several tracks reach the 90% tint cap, so `--bar-track-tint` starts to matter again.  
  - Tracks keep their colour, so the card stays colourful, only paler.  
  - `COLOR-CONTRAST.md`'s house rule "1.5:1 for a bar's track against the card" becomes "the `--bar-track-contrast` value", and `tests/color-contrast.test.ts` checks each track against that value;
    the 7:1 text on the track still holds (paler tracks make it easier).  

- **Recommendation B**: one neutral track for every bar (`--track`, grey), so only the fill carries colour.  
  - A 0% bar is a plain grey row, and a voted bar's colour stands out most.  
  - The card loses the colourful rows that Techniques item 5 asks for, and a bar no longer shows its colour until it has votes.  

- **Recommendation C**: both: A's lever, plus a token to switch to B's neutral tracks, to compare them in the browser.  

Type or Say "Tweak" for A, or "Tweak B" / "Tweak C".  

### ACCEPTED RECOMMENDATION

Accepted by "Tweak A" 2026-11-23 12:57: Recommendation A, the track-contrast lever.  

- `src/public/m3-tokens.css`: `--bar-track-contrast:1.5` (Light) and `--bar-track-contrast-dark:1.5` (Dark), after the track tints, with a comment;
  a ratio above 1 and at most 3, lower for paler tracks.  
- `src/public/pollCard.js`: `trackContrastFromCss()` reads them once on load;
  a missing or out-of-range value falls back to `RESULTS_TRACK_TARGET_CONTRAST` (1.5);
  `trackOn()` takes the scheme's target;
  `barTrackTints()` also reports the two ratios.  
  - At `1.5` the bars look as before;
    try `1.3` or `1.2` and reload.  
  - Below about `1.2`, some tracks reach the `--bar-track-tint` cap (90% card in Light), so raise that too for paler still.  
- `tests/color-contrast.test.ts`: each track is checked against the token's ratio, not a fixed 1.5, and the bars are derived with both tokens' values;
  the 7:1 text on the track and the 3:1 fill are checked as before;
  written, not run (Run Tests not ticked);
  `npx tsc --noEmit` passes.  
- The client suites load no tokens, so they keep 1.5.  
- `COLOR-CONTRAST.md`: the house rule and Result colours, Track, name the lever;
  `tasks.md` T051.  

## TWEAK16 Phone Card Title Wraps Under The Icons  
[X] Resolved  
[ ] Run Tests  

Regarding the Poll Card Title and Subtitle, word wrapping:  

At 800px viewport, the title wraps correctly around the icons in the top right of the card:  
![alt text](image-4.png)  

However,  at480 and below, the wrapping isn't correct:  
![alt text](image-5.png) 

### RECOMMENDATION

The title keeps the icons' corner clear with an empty float (`.question::before`) one title line tall.  
On phones (640px and narrower) `phone-card-m3.css` sets that float to `height:36px`, but the phone type scale makes a title line 35px (`--md-sys-typescale-title-large-line-height`).  
The float therefore reaches 1px into the second line, so line 2 is shortened as well and the space under the icons stays empty.  

- **Recommendation**: remove `height:36px` from the phone rule `.card-face .question-row .question::before`, keeping `width:48px`.  
  The float then takes the shared rule's height, one title line (`1lh`, with its `1.27em` fallback), on phones as on wider screens, and lines 2 and 3 run under the icons.  
  - `src/public/phone-card-m3.css`: the one declaration.  
  - `tests/phone-sheets.test.ts`: a test that the phone float sets no height of its own.  
  - `tasks.md` T052 (`COLOR-CONTRAST.md` covers colours only, so it does not change).  
  - The icons' 48px tap targets still overlap the top 5px of line 2, as they overlap line 1 now; a tap there opens the icon, as before.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 15:51.  

- `src/public/phone-card-m3.css`: the phone rule `.card-face .question-row .question::before` is now `{ width:48px; }`;
  the float takes the shared one-line height from `pollCard-m3.css`.  
- `tests/phone-sheets.test.ts`: "the card title beside the icons in the phone layout" checks the phone float sets width only, and the shared rule sets `height:1lh`.  
  Written, not run (Run Tests is empty); `npx tsc --noEmit` passes.  
- `tasks.md` T052.  

## TWEAK17 Poll Card Title Section With A Bottom Rule  
[X] Resolved  
[ ] Run Tests  

On the Poll Card on the Home Page and in Maximized view,  
render the title, subtitle and top right icons in a section of its own,  
with a 2px border on the bottom.  

As shown in this mockup:  
![alt text](image-6.png)

### RECOMMENDATION

The title, subtitle and icons are already one block in the card's markup, `.question-wrap`, on both faces of the card (results and voting), in the grid and maximized.  
So the section needs only CSS, no markup change.  

- **Recommendation**: give `.question-wrap` a bottom border of `2px solid var(--line)` (the card's own border colour, so it reads in Light and Dark), running from edge to edge of the card as in the mockup.  
  - The card face has 22px side padding (`pollCard.css`); the section takes `margin:0 -22px 12px` and `padding:0 22px 8px`, so the rule reaches both edges and nothing inside moves sideways.  
  - 8px between the subtitle and the rule, 12px between the rule and the notes or bars.  
  - Scoped to `.card-viewport:not(.card-shell-viewport)`, the Home Page and Maximized cards, as asked.  
  - The phone sheet's own `.question-wrap{ margin-bottom:6px; }` would be overridden, so it is removed.  
  - `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`, a test in `tests/m3-assets.test.ts`, `tasks.md` T053.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 16:01.  

- `src/public/pollCard-m3.css`: `.card-viewport:not(.card-shell-viewport) .card-face .question-wrap{ margin:0 -22px 12px; padding:0 22px 8px; border-bottom:2px solid var(--line); }`.  
- `src/public/phone-card-m3.css`: `.card-face .question-wrap{ margin-bottom:6px; }` removed.  
- `tests/m3-assets.test.ts`: "closes the card's title section with a 2px rule from edge to edge, matching the face's side padding" checks the rule, the face's `18px 22px 16px` padding it matches, and that the phone sheet no longer sets `.question-wrap`.  
  Written, not run (Run Tests is empty); `npx tsc --noEmit` passes.  
- `tasks.md` T053.  

## TWEAK18 One Fill For Both Search Fields  
[X] Resolved  
[ ] Run Tests  

Currently the fill color of the Search field in the header is set to 
--header-search-background  
which ultimately comes from  
--md-sys-color-surface-container-high

Where does the color for the Search field on the Search tab come from?  
We would like both to be set by the same CSS variable so that they both change consistently when the theme changes.

### RECOMMENDATION

**Answer**: the Search tab's field is filled in `src/public/single-column-m3.css`, `.search-tab-form{ … background:var(--md-sys-color-surface); }`, the M3 role directly, with no lever of its own.  
In Light that is `--md-sys-color-surface`, not the header field's `--md-sys-color-surface-container-high` (`#F4F8F6`), so the two can differ and change separately.  

- **Recommendation**: one token for both fields, `--search-field-background`, replacing `--header-search-background` in both alias blocks of `m3-tokens.css`, with the same value, `var(--md-sys-color-surface-container-high)`.  
  - `header-tab-bar-m3.css` (`.header-search`) and `single-column-m3.css` (`.search-tab-form`) both take `background:var(--search-field-background)`.  
  - The header field is unchanged; the Search tab's field takes the header field's colour.  
  - The name drops "header", since the token is no longer the header's alone.  
  - Tests in `tests/m3-assets.test.ts`; `COLOR-CONTRAST.md` Techniques item 8 and the Change log; `tasks.md` T054.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 16:16.  

- `src/public/m3-tokens.css`: `--search-field-background:var(--md-sys-color-surface-container-high);` in the Light and the Dark alias block, in place of `--header-search-background`.  
- `src/public/header-tab-bar-m3.css`: `.header-search` fills from `var(--search-field-background)`.  
- `src/public/single-column-m3.css`: `.search-tab-form` fills from `var(--search-field-background)` (was `var(--md-sys-color-surface)`).  
- `tests/m3-assets.test.ts`: the header levers test names the new token;
  "fills the header's Search field and the Search tab's field from one token, in both schemes" checks both uses, the token in both alias blocks, and that the old name is gone.  
  Written, not run (Run Tests is empty); `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md`: Techniques item 8 and a Change log row; `tasks.md` T054.  

## TWEAK19 Search Tab Field Matches The Header's  
[X] Resolved  
[ ] Run Tests  

Update the Search field in the Search Tab page so that is has a search icon and rounded corners the same as the header's Search field.  

![alt text](image-7.png)

### RECOMMENDATION

The header's field is a form whose first child is a submit button, `.search-icon-btn`, holding the magnifier; it is fully rounded (`--md-sys-shape-corner-full`) with `padding:0 16px 0 8px` and `gap:4px`.  
The magnifier's look (size, colour, hover and press layers) is set on `.search-icon-btn` for the whole page, not only in the header.  

- **Recommendation**: give the Search tab's form the same button and shape.  
  - `src/public/index.html`: the header's magnifier button, same glass, as the first child of `#searchTabForm`; it submits the form, which `searchTab.js` already handles, so no script changes.  
  - `src/public/single-column-m3.css`: `.search-tab-form` takes `border-radius:var(--md-sys-shape-corner-full)`, `padding:0 16px 0 8px` and `gap:4px`, the header field's values (it was `corner-medium`, `0 14px`, `10px`).  
  - `src/public/phone-m3.css`: in the phone layout the field's padding becomes `0 8px`, and the magnifier is a 48px target like the clear button beside it.  
  - Tests in `tests/client-search-tab-field.test.ts` and `tests/m3-assets.test.ts`; `COLOR-CONTRAST.md` Techniques item 8; `tasks.md` T055.  
  - The "/" key hint stays in the header only; the Search tab's field already takes "/" when it is on screen.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 16:22.  

- `src/public/index.html`: `<button class="search-icon-btn" type="submit" aria-label="Search" title="Search">` with the header's glass, before `#searchTabBox`.  
- `src/public/single-column-m3.css`: `.search-tab-form` fully rounded, `padding:0 16px 0 8px`, `gap:4px`.  
- `src/public/phone-m3.css`: `.search-tab-form{ height:64px; padding:0 8px; }`;
  `.search-tab-form .search-icon-btn, .search-tab-form .header-search-clear{ width:48px; height:48px; }`.  
- `tests/client-search-tab-field.test.ts`: "starts with the header's magnifier, a submit button drawn with the same glass".  
- `tests/m3-assets.test.ts`: "rounds the Search tab's field fully, as the header's Search field is, with the same padding around its magnifier".  
  Written, not run (Run Tests is empty); `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Techniques item 8; `tasks.md` T055.  

## TWEAK20 Footer Above The Page Glows  
[X] Resolved  
[ ] Run Tests  

Prevent the footer from being altered by the page background gradients.  

![alt text](image-8.png)

### RECOMMENDATION

The page glows are one layer, `.page-decor`, fixed to the window at `z-index:0` (`tabs.css`).  
The page's content (`.page`) sits above it at `z-index:1`, but the footer is appended to `<body>` after `.page` (`app.js`) with no position of its own;
a positioned layer paints over unpositioned blocks, so the glows are drawn on top of the footer and wash out its green.  

- **Recommendation**: give `.site-footer` `position:relative; z-index:1` in `src/public/footer-m3.css`, as `.page` has.  
  - The footer then paints above the glows on every page that has it, and keeps `--md-sys-color-primary` exactly.  
  - It stays below the fixed header, the Tab Bar and the cookie banner, which sit higher.  
  - A test in `tests/client-footer.test.ts`; `COLOR-CONTRAST.md` Techniques item 7; `tasks.md` T056.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 16:25.  

- `src/public/footer-m3.css`: `.site-footer` gains `position:relative; z-index:1;`, with a comment saying why.  
- `tests/client-footer.test.ts`: "is drawn above the page glows, as the page itself is, so they never tint it" checks the footer's position and z-index, and that `.page-decor` is still fixed at `z-index:0`.  
  Written, not run (Run Tests is empty); `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Techniques item 7; `tasks.md` T056.  

## TWEAK21 Icon Button Fill #C0D2C8  
[X] Resolved  
[ ] Run Tests  

Set the fill color of the refresh icon on the home page to 
#C0D2C8  
![alt text](image-9.png)  

Also, any other icon that is currently has the fill of  
#D1E8D5  
change it to #C0D2C8

### RECOMMENDATION

`#D1E8D5` is Light's `--md-sys-color-secondary-container`.  
Changing that role would also recolour things that are not icons: the Live Results chip, tonal buttons, the pressed notes-editor marks, invitee chips, the open admin search row and toggle, and the pressed graph and voter segments.  
The icons filled with it are three filled icon buttons: Refresh (`--tab-refresh-background`), the back arrow (`.back-arrow`) and, on phones, the vote bar's icon button (`.vote-bar .icon-btn`).  

- **Recommendation**: a new per-scheme token, `--icon-button-background`, `#C0D2C8` in Light, used by those three buttons.  
  - `--tab-refresh-background` becomes `var(--icon-button-background)`;
    `back-arrow-m3.css` and `phone-card-m3.css` fill from it too.  
  - Dark keeps `var(--md-sys-color-secondary-container)` (`#374B3D`): in Dark, `#D1E8D5` is the icon's glyph colour, not its fill.  
  - `--md-sys-color-secondary-container` keeps `#D1E8D5` for everything else.  
  - The glyph (`#374B3D`) on `#C0D2C8` is about 5.9:1; a new Required pair keeps it at 3:1 or more in both schemes.  
  - Tests in `tests/m3-assets.test.ts` and `tests/back-arrow-sheet.test.ts`; `COLOR-CONTRAST.md` (Required pair, Techniques item 8, Change log); `tasks.md` T057.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 16:50.  

- `src/public/m3-tokens.css`: `--icon-button-background:#C0D2C8;` (Light) and `var(--md-sys-color-secondary-container)` (Dark);
  `--tab-refresh-background:var(--icon-button-background);` in both.  
- `src/public/back-arrow-m3.css` (`.back-arrow`) and `src/public/phone-card-m3.css` (`.vote-bar .icon-btn`): `background:var(--icon-button-background);`.  
- `tests/m3-assets.test.ts`: the header levers test expects the new `--tab-refresh-background`;
  "fills the filled icon buttons (Refresh, back arrow, phone vote bar) from one token, #C0D2C8 in Light" checks the token, its three uses and that the M3 role is unchanged.  
- `tests/back-arrow-sheet.test.ts`: the back arrow fills from the token.  
  Written, not run (Run Tests is empty); the test files parse (esbuild), and `npx tsc --noEmit` passes (it covers `src/` only).  
- `COLOR-CONTRAST.md`: Required pair `--md-sys-color-on-secondary-container` on `--icon-button-background`, 3:1, both schemes;
  Techniques item 8; a Change log row.  
- `tasks.md` T057.  

## TWEAK22 One Palette For Automatic And Creator Colours  
[-] Resolved (will not be resolved)  
[ ] Run Tests  

The existence of two different palettes for automatic assignement and creator's choice,  
wasn't something unintentional, and likely a result of me changing the automatic palette but not changing the creator's choice palette accordingly.  

export const BAR_PALETTE: readonly BarPaletteColor[] = [];
const RESULTS_PALETTE_ENTRIES = []

We are going to go back to using this palette:   
const RESULTS_PALETTE_ENTRIES = [
  { hex: '#880015', name: 'darkred' },
  { hex: '#C8468B', name: 'palevioletred' },
  { hex: '#0808FD', name: 'blue' },
  { hex: '#1A539E', name: 'darkslateblue' },
  { hex: '#0695F5', name: 'dodgerblue' },
  { hex: '#000000', name: 'black' },
  { hex: '#404040', name: 'darkslategray' },
  { hex: '#7D7D7D', name: 'gray' },
  { hex: '#800080', name: 'purple' },
  { hex: '#B045B0', name: 'darkorchid' },
  { hex: '#FF6601', name: 'orangered' },
  { hex: '#FC8E45', name: 'coral' },
  { hex: '#007A7E', name: 'teal' },
  { hex: '#399FA2', name: 'lightseagreen' }
];

And then the creator's palette we be derived from that with these two colors prepended:  
const SEMANTIC_AFFIRMATIVE_COLOR = '#006120';
const SEMANTIC_NEGATIVE_COLOR = '#F91010';

Then after implementing that change,  
let us know which individual colors in the palette:
- are not suitable
- why they are not suitable
- what your recommendation is to make it suitable or replace it

The reason we are going back to that original palette is because it has received favorable reviews  
particularly because of the order where bars beside each otther don't clash visually.  

### RECOMMENDATION

**Implemented** (2026-11-23 17:47).  

- `src/public/pollCard.js`: `RESULTS_PALETTE_ENTRIES` is the reviewed original again: darkslategray `#404040`, gray `#7D7D7D` and coral `#FC8E45` are back in their places.  
- `src/polls/barPalette.ts`: `RESULTS_PALETTE` holds the same fourteen colours;
  `BAR_PALETTE`, the creator's palette, is `AFFIRMATIVE_COLOR` (darkgreen `#006120`) and `NEGATIVE_COLOR` (red `#F91010`) followed by `RESULTS_PALETTE`, sixteen colours.  
  The server accepts only these when a colour is chosen, and still keeps any colour a poll already has (yellow, plum and the rest of the old list stay drawable).  
- `tests/bar-palette.test.ts` checks both lists and that `pollCard.js` holds the same palette, in the same order, and the same Yes and No colours.  
- Tests that used a colour no longer offered now use one that is: `tests/polls-colors.test.ts` (`#06D400` → `#880015`), `tests/polls-admin-wizard.test.ts` (`#FF91CB` → `#C8468B`), and `tests/client-admin-wizard.test.ts` (the swatch list, its count, and the keyboard test's first and last swatches).  
- `COLOR-CONTRAST.md` Result colours and Change log; `tasks.md` T058.  
- Written, not run (Run Tests is empty).  
  `tests/color-contrast.test.ts` will fail its ΔE 13 check for the pairs below until they are resolved.  

**How each colour is drawn.**  
`pollCard.js` draws a fill that stands 3:1 from the card: a colour too pale on the white card is darkened, and one too dark on the dark card is lightened.  
Distances are ΔE (CIE76) between the colours as drawn; below 13 the house rule fails, and below about 10 two bars read as the same colour.  

**Not suitable:**  

- **coral `#FC8E45`, in Light.**  
  It stands only 2.3:1 on the white card, so it is darkened to `#F66404`, which is the drawn orangered (`#FA6300`) to within ΔE 2.3.  
  The two are neighbours (orangered → coral), so two bars side by side look identical.  
  In Dark it is fine (ΔE 25.6 from orangered).  
  Any orange dark enough for 3:1 on white lands near orangered; a pale coral cannot be kept on a white card.  
- **black `#000000` and darkslategray `#404040`, in Dark.**  
  Both are too dark on the dark card, so both are lifted to the same `#6B6B6B`: ΔE 0, and they are neighbours (black → darkslategray).  
- **gray `#7D7D7D`, in Dark.**  
  It is drawn as is, but only ΔE 7.2 from that `#6B6B6B`, and it follows darkslategray: three bars in a row read as one grey.  
  In Light all three greys are distinct (ΔE 25–27).  

**Close but passing** (no change needed): teal and lightseagreen, neighbours, ΔE 14.0 in both schemes;
purple and darkorchid, neighbours, 18.1 in Light;
darkslateblue and dodgerblue, neighbours, 18.2 in Dark;
red (No) and darkred 18.9 in Dark.  

- **Recommendation A** _(recommended)_: replace the three, each in its own place, so the order and the colour families stay.  
  - coral `#FC8E45` → peru `#CD853F`: the nearest soft orange that stands 3:1 on white (drawn `#CC843D`); ΔE 39.7 from orangered in Light, 40.9 in Dark.  
  - darkslategray `#404040` → saddlebrown `#8B4513`: a dark, quiet colour after black, with a hue, so Dark cannot collapse it; ΔE 61.5 (Light) and 57.5 (Dark) from black.  
  - gray `#7D7D7D` → darkgray `#9E9E9E`: a lighter grey, drawn `#949494` in Light; ΔE 19.9 from black's `#6B6B6B` in Dark, 54 and more from saddlebrown.  
  - With all three, the closest pair in either scheme is teal and lightseagreen (14.0), and the ΔE 13 check passes.  
- **Recommendation B**: replace coral only (A's first item).  
  - Light passes; Dark still draws black and darkslategray alike and gray 7.2 from them, so the check fails for Dark.  
- **Recommendation C**: keep the palette as it is and accept the clashes.  
  - The ΔE check would need these pairs listed as exceptions, and on a dark card two neighbouring bars would be the same grey.  

### ACCEPTED RECOMMENDATION

Closed by the developer as "will not be resolved" 2026-11-23 18:31.  

- The palette change is kept as implemented: the reviewed original palette in `pollCard.js` and `barPalette.ts`, and the creator's palette derived from it.  
- None of Recommendations A, B or C was applied: coral, darkslategray and gray stay as they are.  
- `tests/color-contrast.test.ts` will still fail its ΔE 13 check for coral and orangered (Light) and for black, darkslategray and gray (Dark), until the palette is changed or the check is.  
- No further files changed.  

## TWEAK23 Light Mode Palette Suitability  
[-] Resolved (manually)  
[ ] Run Tests  
Test the palette in pollCard.js for suitabality in light mode.

### RECOMMENDATION

**Tested** (`RESULTS_PALETTE_ENTRIES` in `pollCard.js` as it stands, with Yes `#006120` and No `#F91010`, on the Light card `#FFFFFF`, through `pollCard.js`'s own `barColorsOf` and the track levers in `m3-tokens.css`).  
A scratch script, not a test file; no project file changed.  

**Contrast: all pass.**  

- Every fill stands 3:1 or more on the card as drawn.  
  Only two are shifted to get there: orangered (2.94:1 → `#FA6300`, a change too small to see) and coral (2.31:1 → `#F66404`).  
- Text on every fill is 4.5:1 or more (lowest: palevioletred, black text, 4.70:1).  
- Text on every track is 7:1 or more (lowest: teal, 7.07:1).  

**Distinctness, as drawn (ΔE CIE76; the house rule is 13):**  

- **coral is not suitable**: drawn `#F66404`, ΔE 2.3 from orangered (`#FA6300`), and the two are neighbours.  
  Side by side they are one colour; under red-green colour blindness the gap is 0.3–0.8.  
  This is the only failure in Light.  
- Close but passing, both neighbours: teal / lightseagreen 14.0, purple / darkorchid 18.1.  
- The three greys are distinct in Light: black / darkslategray 27.1, darkslategray / gray 25.3.  
- Every other neighbour pair is 25 or more apart, and stays 13 or more apart under protan and deutan colour blindness (Machado 2009, full severity), apart from orangered / coral.  

**Under colour blindness, pairs that are not neighbours** (they meet only when the palette wraps, or with Yes/No):  

- deutan: palevioletred / gray 4.9, No / coral 8.3, No / orangered 9.1, Yes / darkred 9.2, palevioletred / lightseagreen 9.6;  
- protan: darkslateblue / darkorchid 6.0, gray / teal 7.4.  
- These are noted only: no palette of fourteen saturated colours keeps every pair apart for every viewer, and bar labels carry the meaning.  

- **Recommendation A** _(recommended)_: replace coral `#FC8E45` with peru `#CD853F` in its place, in `pollCard.js` and `barPalette.ts`.  
  - Peru stands 3:1 on white (drawn `#CC843D`), ΔE 39.7 from orangered, and fixes the only Light failure.  
- **Recommendation B**: no change; TWEAK22 left the palette as it is.  

### ACCEPTED RECOMMENDATION

Resolved manually by the developer, recorded 2026-11-23 18:38.  

**What changed**: only `src/polls/barPalette.ts`.  
`RESULTS_PALETTE` now has sixteen entries: coral moved to after lightseagreen and recoloured `#817F26`, and peru `#db9044` and yellow `#FFFB4B` added at the end.  
`src/public/pollCard.js` is unchanged (coral `#FC8E45` in its old place, no peru or yellow).  

**The new colours in Light** (through `pollCard.js`'s `barColorsOf`): all pass contrast;
`#817F26` drawn as is, `#DB9044` darkened to `#D68029`, `#FFFB4B` darkened to `#999600` (an olive, no longer yellow on the white card);
closest new pair `#817F26` / `#FFFB4B`, ΔE 19.7.  
Under red-green colour blindness, `#DB9044` and `#FFFB4B` come within ΔE 4–8 of orangered, No and each other.  

**Open issues found in verification** (not changed, the developer's edit is kept as written):  

- `peru` is `#db9044` in lower case; `isPaletteColor` compares upper-case hex, so saving a choice in peru is refused (400).  
- The automatic palette (`pollCard.js`) and `RESULTS_PALETTE` differ, so `tests/bar-palette.test.ts` fails, and the creator's palette is no longer the automatic palette with Yes and No in front.  
- `#817F26` is an olive but keeps the name "coral", which the picker shows as its label and tooltip.  
- `tests/bar-palette.test.ts` (fourteen entries, sixteen in `BAR_PALETTE`) and `tests/color-contrast.test.ts` (fourteen base colours) expect the old counts; the wizard tests expect the old swatch list.  

## TWEAK24 One Source Of Truth For The Palette  
[X] Resolved  
[ ] Run Tests  

In the previous TWEAK, I made the changes in barPalette.ts by mistake instead of pollCard.js.  
Having two palettes that should be identical is going to cause problems.  
Is there a way to maintain just one source of truth for the palette?  

### RECOMMENDATION

**Answer**: yes.  
Today the palette is written twice because `pollCard.js` is a plain browser script that cannot import `src/polls/barPalette.ts`;
`tests/bar-palette.test.ts` only catches the two drifting apart.  
The server's list can be the only one: on the Home page (the only page that loads `pollCard.js`) every card is built by `tabs.js` after it has `/api/config`, which already carries `barPalette` and the choice limits (`choiceBounds`).  

- **Recommendation A** _(recommended)_: `src/polls/barPalette.ts` is the source; the browser takes the palette from `/api/config`.  
  - `/api/config` adds `resultsPalette` (`RESULTS_PALETTE`) and `yesNoColors` (`AFFIRMATIVE_COLOR`, `NEGATIVE_COLOR`) beside `barPalette`.  
  - `tabs.js` hands them to each card with `choiceBounds`; `pollCard.js` draws from what it is handed, and `RESULTS_PALETTE_ENTRIES`, `SEMANTIC_AFFIRMATIVE_COLOR` and `SEMANTIC_NEGATIVE_COLOR` lose their literal lists.  
  - If `/api/config` fails, cards fall back to one neutral grey for every unset choice (and Yes/No keep no special colour), rather than a second copy of the palette.  
  - Tests that read the palette from `pollCard.js`'s text (`tests/color-contrast.test.ts`, `tests/client-bar-colours.test.ts`) import it from `barPalette.ts` instead; `tests/bar-palette.test.ts` drops its in-step check.  
  - A palette edit then means one file and a server restart; `/api/config` is cached for up to 5 minutes, so an open page sees it after that.  
  - About a dozen files, client and server; the cards' colour logic is unchanged.  
- **Recommendation B**: `pollCard.js` is the source; the server reads the list from it.  
  - `barPalette.ts` would parse `RESULTS_PALETTE_ENTRIES` out of `src/public/pollCard.js` at start-up.  
  - Fragile: production serves a build-transformed copy in `dist/public`, and a server that parses a browser script breaks on any change to how the list is written.  
- **Recommendation C**: keep two copies, kept in step by the test (as now).  
  - No code change; an edit to one file alone still fails `tests/bar-palette.test.ts`, but only when the tests are run.  

### ACCEPTED RECOMMENDATION

Recommendation C accepted by "tweak c" 2026-11-23 18:57.  

- The palette stays in two places, `RESULTS_PALETTE_ENTRIES` in `src/public/pollCard.js` and `RESULTS_PALETTE` in `src/polls/barPalette.ts`, each with a comment naming the other;
  `tests/bar-palette.test.ts` fails when they differ.  
- Files unchanged (no edit needed).  
- As left by TWEAK23 the two differ (sixteen colours in `barPalette.ts`, fourteen in `pollCard.js`), so that test fails until one is copied into the other.  

## TWEAK25 Light Mode Check Of The Sixteen-Colour Palette  
[X] Resolved  
[ ] Run Tests  

Test the palette in pollCard.js for suitability in light mode.  

The color names will not be correct. 

### RECOMMENDATION

**Tested** (`RESULTS_PALETTE_ENTRIES` in `pollCard.js` as it stands, sixteen colours, with Yes `#006120` and No `#F91010`, on the Light card `#FFFFFF`, through `pollCard.js`'s own `barColorsOf` and the track levers in `m3-tokens.css`).  
A scratch script, not a test file; no project file changed.  
Names are ignored, as the requirement says; colours are named by their hex where it matters.  

**Contrast: all pass.**  

- Every fill stands 3:1 or more on the card as drawn.  
  Three are shifted to get there: orangered (2.94:1 → `#FA6300`, too small a change to see), `#DB9044` (2.60:1 → `#D68029`) and `#FFFB4B` (1.10:1 → `#999600`).  
- `#FFFB4B` is drawn as `#999600`, a dark olive-yellow: on the white card it will not look like the yellow chosen.  
- Text on every fill is 4.5:1 or more (lowest: palevioletred, 4.70:1); text on every track 7:1 or more (lowest: teal, 7.07:1).  

**Distinctness, as drawn (ΔE CIE76; the house rule is 13): all pass.**  

- The closest pairs are teal / lightseagreen 14.0 (neighbours), purple / darkorchid 18.1 (neighbours) and `#817F26` / `#FFFB4B` 19.7 (two olives, not neighbours).  
- The coral / orangered clash of TWEAK23 is gone; every neighbour pair is 14 or more apart.  

**Under red-green colour blindness (Machado 2009, full severity), neighbours:**  

- `#DB9044` → `#FFFB4B`: 3.9 (deutan), 8.1 (protan): these two bars look alike to many colour-blind viewers.  
- `#817F26` → `#DB9044`: 7.8 (protan).  
- Every other neighbour pair stays 13 or more apart.  
- Pairs that are not neighbours and come within 10: No / `#FFFB4B` 3.4 and No / `#DB9044` 7.2 (deutan); orangered / `#DB9044` 4.6 (protan); palevioletred / gray 4.9 (deutan); darkslateblue / darkorchid 6.0 (protan); and a few between 7 and 10.  

**The code around the palette** (found while testing):  

- `src/polls/barPalette.ts` holds the same sixteen colours in the same order: the two lists are in step.  
- The list in `pollCard.js` is now written `{ name: "…", hex: "…" }`; the comment under it still says equal colours are "14 entries apart" (now 16).  
- Tests still expect the fourteen-colour list:
  `tests/bar-palette.test.ts` (the fourteen-colour list, its in-step check, which reads the old `{ hex: '…', name: '…' }` form and so finds nothing, and sixteen in `BAR_PALETTE`, now eighteen);
  `tests/color-contrast.test.ts:252` (`toHaveLength(14)`);
  `tests/client-admin-wizard.test.ts` (the swatch list, its count of seventeen, and the last swatch, now "yellow").  

- **Recommendation A** _(recommended)_: bring the tests and the comment in line with the sixteen-colour palette.  
  - `tests/bar-palette.test.ts`: the sixteen colours in order, eighteen in `BAR_PALETTE`, and an in-step check that reads either way of writing an entry.  
  - `tests/color-contrast.test.ts`: sixteen base colours.  
  - `tests/client-admin-wizard.test.ts`: the swatch list from `BAR_PALETTE`, nineteen swatches with Automatic, "yellow" as the last.  
  - The comment in `pollCard.js`: "16 entries apart".  
  - No colour changes.  
- **Recommendation B**: also swap `#DB9044` and `#817F26`, or move `#FFFB4B` elsewhere in the order, so no two neighbours merge under colour blindness, then do A.  
  - Changes the order you chose; the order is what reviewers liked, so only if colour-blind viewers matter here.  
- **Recommendation C**: report only, no change.  

### ACCEPTED RECOMMENDATION

Recommendation A accepted by "tweak a" 2026-11-23 19:18, adjusted while implementing it.  

While the tests were being updated the palette changed again (fifteen colours in `pollCard.js`, reordered, `#FFFB4B` gone; the same fifteen in `barPalette.ts` in the old order).  
So instead of pinning a list that is still being chosen, the tests now follow whatever the list holds; only the check that the two files agree stays strict.  

- `tests/bar-palette.test.ts`:
  the automatic colours are unique in name and hex, and neither is the Yes or No colour;
  `BAR_PALETTE` is Yes, No, then `RESULTS_PALETTE`, with list-length-plus-two unique names and hexes;
  `pollCard.js` holds the same list in the same order, whether an entry is written name first or hex first, with either quote.  
- `tests/color-contrast.test.ts`: the base palette read from `pollCard.js` must equal `RESULTS_PALETTE` (was a count of fourteen).  
- `tests/client-admin-wizard.test.ts`: the swatch list, its count and the last swatch come from `BAR_PALETTE`.  
- `src/public/pollCard.js`: the comment says equal colours repeat a list length apart (was "14 entries apart").  
- `COLOR-CONTRAST.md` gives no count for the palette; `tasks.md` T059.  
- Written, not run (Run Tests is empty); the three test files parse (esbuild), `npx tsc --noEmit` passes.  

As the files stand at 2026-11-23 19:18:  

- the two lists hold the same fifteen colours in different orders, so the in-step check fails until one order is copied to the other;
- in Dark, black and darkslategray are drawn alike (ΔE 0) and gray 7.2 from both, and they are now neighbours (black → darkslategray → gray), so the ΔE 13 check fails for Dark.  

## TWEAK26 Proper Colour Names And A Dark Palette  
[X] Resolved  
[ ] Run Tests  

I removed yellow for the light palette.  
Please assign the proper name to the colors in pollCard.js.  

We are going to need a different palette for the dark theme.  
Please add the arrays for that, initialized to the current palette and we will start tweaking it for dark theme from there.

### RECOMMENDATION

**Names.** Each name becomes the nearest CSS named colour to its hex (ΔE CIE76; the current comment cites the xkcd survey, but the names in use are CSS ones).  
Five change; the rest are already the nearest:  

- `#880015` darkred → **maroon** (ΔE 8.0, was 10.6);  
- `#C8468B` palevioletred → **mediumvioletred** (14.8, was 19.6);  
- `#399FA2` lightseagreen → **darkcyan** (8.5, was 11.9);  
- `#B045B0` darkorchid → **mediumorchid** (12.5, was 25.2);  
- `#817F26` coral → **olive** (10.6, was 58.1).  

The same names go into `src/polls/barPalette.ts`, whose list is also brought into `pollCard.js`'s order (they differed after TWEAK25), so the creator's picker shows the new names.  

**Dark palette.** `RESULTS_PALETTE_ENTRIES_DARK` in `pollCard.js`, a copy of the Light list, same length and order:
in Dark, wherever Light entry *i* would be drawn (an automatic colour, or the same colour chosen by the creator), Dark entry *i* is drawn instead, through the same 3:1 fill, track and text rules.  

- `darkTwinOf(hex)` looks the twin up; Yes, No and any colour in neither list (older creators' colours) map to themselves.  
- The bars' Dark colours (`darkBarColorsFor`) and the results graph's lines in Dark (`lineGraph.js`) both use it.  
- Nothing looks different until the Dark list is edited.  
- The server needs no Dark list: it stores and checks the Light colour, and Dark is only how it is drawn.  
- Tests in `tests/bar-palette.test.ts` and `tests/color-contrast.test.ts`; `COLOR-CONTRAST.md` Result colours; `tasks.md` T060.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 19:28.  

- `src/public/pollCard.js`:
  the five names above; the source comment now cites CSS named colours;
  `RESULTS_PALETTE_ENTRIES_DARK` (a copy of the Light list);
  `DARK_TWINS` and `darkTwinOf`, used by `darkBarColorsFor` for the fill, track and text, and exported as `PollCard.darkTwinOf`.  
- `src/public/lineGraph.js`: `lineColorOf` draws from `PollCard.darkTwinOf(stored)` when `<html data-theme="dark">`.  
- `src/polls/barPalette.ts`: `RESULTS_PALETTE` with the new names, in `pollCard.js`'s order.  
- `tests/bar-palette.test.ts`: the Dark list has one six-digit colour for each Light entry, none repeated.  
- `tests/color-contrast.test.ts`: `darkTwinOf` maps Light entry *i* to Dark entry *i* in either letter case and leaves Yes, No and other colours alone;
  `lineGraph.js` uses it.  
  The Dark ΔE 13 check now judges the Dark list as drawn, so it is where Dark tweaking shows; it still fails for black, darkslategray and gray.  
- Written, not run (Run Tests is empty); the test files parse (esbuild), both scripts parse, `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Result colours; `tasks.md` T060.  

## TWEAK27 Temporary Half-Filled Bars For Palette Testing  
[X] Resolved  
[ ] Run Tests  

As a temporary testing technique, we need every bar on every poll to be rendered 50% filled.  

Then it will be removed after finalizing the palettes.

### RECOMMENDATION

Every bar's fill width is set in one place, `setFillWidth` in `src/public/pollCard.js` (the fill and the clipped text over it).  

- **Recommendation**: one switch there, `const PALETTE_PREVIEW_HALF_FILL = true;`, that draws every bar at 50% whatever its share.  
  - The percentage and the vote counts shown stay the real ones; only the fill's length changes, in every poll, on every face, in Light and Dark.  
  - The results graph is not affected.  
  - Removing it later: delete the constant and use `pct` again (two lines), or set it to `false`.  
  - A reminder test in `tests/bar-palette.test.ts` fails while it is `true`, so it cannot ship by accident.  
  - `tests/client-bar-colours.test.ts` (fill width equals the share) also fails while it is on.  
  - `tasks.md` T061, left open until the switch is removed.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 19:36.  

- `src/public/pollCard.js`: `PALETTE_PREVIEW_HALF_FILL = true` above `setFillWidth`, with a comment saying it is temporary;
  `setFillWidth` draws `50%` while it is on.  
- `tests/bar-palette.test.ts`: "draws bars at their real share: the temporary half-filled palette preview is switched off", failing on purpose while the switch is on.  
- `tasks.md` T061 (open).  
- Written, not run (Run Tests is empty); the script and the test parse.  

## TWEAK28 Dark Palette Paired With The Light Palette By Index  
[X] Resolved  
[ ] Run Tests  
I created a dark palette for testing the colour contrast.
Also, I created corresponding dark versions of the affirmative and negative colors.
export const AFFIRMATIVE_COLOR_DARK: BarPaletteColor = { name: "", hex: "#009932" };
export const NEGATIVE_COLOR_DARK: BarPaletteColor = { name: "red", hex: "#F91010" };  

Here's the idea:  
when colors are automatically assigned to bars, it will be the index of the color that is assigned.  
The semantic colors will need some special value.  
And then when the creator selects a color, the palette they select from will be the light version.  
The dark palette has a corresponding color to the light palette for each index, so that the visual contrast can be tested consistently across both schemes.  

I haven't thought this scheme through completely.  
Please advise if this approach is possible.  

The reason we need to do this is because the dark colors can't be automatically derived from the light palette.  

### RECOMMENDATION

**Yes, the approach works, and most of it is already in place.**  
Pairing by index is what TWEAK26 built:

- Automatic colours are never stored.  
  The card hands them out by position from the Light list (`assignResultColors`), so an automatic bar already is "palette index *i*".  
- A creator's choice is stored as the Light hex.  
  Every Light hex is unique, so it names one index; `darkTwinOf` turns it into Dark entry *i* (`DARK_TWINS`).  
- In other words, the stored Light hex already acts as the index, and your new Dark list is already used by bars and the results graph in Dark.  

What is missing is the semantic colours, and the "special value" for them can simply be their Light hex too:

- Yes `#006120` → `AFFIRMATIVE_COLOR_DARK` `#009932`, and No `#F91010` → `NEGATIVE_COLOR_DARK` `#F91010`, added to the same twin map.  
- The Dark constants belong in `pollCard.js` (beside `SEMANTIC_AFFIRMATIVE_COLOR`), since only the browser draws Dark.  
  `barPalette.ts` stores and checks Light colours only, so `AFFIRMATIVE_COLOR_DARK` and `NEGATIVE_COLOR_DARK` there would be unused (they can stay as notes, or move).  

**Options**

- **A** _(recommended)_: keep the Light hex as the stored key; add Yes and No to the twin map.  
  - `pollCard.js`: `SEMANTIC_AFFIRMATIVE_COLOR_DARK = '#009932'`, `SEMANTIC_NEGATIVE_COLOR_DARK = '#F91010'`, both added to `DARK_TWINS`;  
    the Dark list gets the nearest CSS names, as the Light list has;  
    the Dark constants move out of `barPalette.ts`.  
  - The admin colour picker, in Dark, shows each swatch's Dark twin, so the creator sees what Dark voters will see; it still stores the Light hex.  
  - Tests: Yes and No map to their Dark twins; every Dark entry, Yes and No, are unique; the Dark ΔE check covers them.  
  - <u>Pros</u>: no database change, no migration, no server change; stored colours keep their meaning ("stored colours never change", R5).  
  - <u>Cons</u>: if a Light hex is later edited, polls that stored the old hex lose their Dark twin and are drawn from the old hex in Dark (rare: only creators' explicit choices are stored).  
- **B**: store the index instead of the hex (`choices.color` becomes `0`–`14`, `yes`, `no`).  
  - <u>Pros</u>: editing a Light hex later re-colours every poll consistently in both schemes.  
  - <u>Cons</u>: a migration of every stored colour, API, OpenAPI and server-check changes;
    reordering the palette (done for neighbour contrast) would silently re-colour every poll that chose a colour;
    older colours outside the palette need yet another value.  
- **A + guard**: A, plus a test that fails when a Light hex is changed or removed while stored polls might use it (a list of retired hexes kept as twins).  
  Worth adding only once the palettes are final.  

Type or Say "tweak a" (or b) to have one implemented.  

### ACCEPTED RECOMMENDATION

Option A, accepted by "tweak a" 2026-11-23 20:43.  
The stored Light hex stays the key that names a palette position; Yes and No join the Dark lookup.  

- `src/public/pollCard.js`:
  - `SEMANTIC_AFFIRMATIVE_COLOR_DARK = '#009932'` and `SEMANTIC_NEGATIVE_COLOR_DARK = '#F91010'`, added to `DARK_TWINS`, so Yes and No bars and graph lines use them in Dark;  
  - the Dark list's names filled in with the nearest CSS names (fuchsia, hotpink, dodgerblue, blueviolet, deepskyblue, darkturquoise, mediumorchid, darkgray, gainsboro, yellow, plum, orangered, mediumspringgreen, greenyellow, gold).  
- `src/polls/barPalette.ts`:
  - the developer's `AFFIRMATIVE_COLOR_DARK` and `NEGATIVE_COLOR_DARK` stay there after all (Yes named forestgreen), because the creator's picker needs them;  
  - `RESULTS_PALETTE_DARK` (the same Dark list as `pollCard.js`), `BAR_PALETTE_DARK`, and `SERVED_BAR_PALETTE`, the picker palette with each colour's `darkHex`.  
- `src/routes/api.ts`: `/api/config` serves `SERVED_BAR_PALETTE`; `postman/openapi.json` documents `darkHex`.  
- `src/public/adminCard.js`: `paintSwatch` sets `--swatch` and `--swatch-dark` on the picker swatches, the colour dots and the Summary swatches;
  `src/public/admin-card-m3.css` shows `--swatch-dark` in Dark.  
  The colour saved is still the Light hex.  
- Tests:
  - `tests/bar-palette.test.ts`: the Dark list and Dark Yes and No match `pollCard.js`; every Dark colour is valid and unique; the served palette carries the Dark twins;  
  - `tests/color-contrast.test.ts`: Yes and No map to their Dark twins; other colours map to themselves;  
  - `tests/client-admin-wizard.test.ts`: each swatch carries its Dark twin, and the Dark rule is in the sheet.  
- Written, not run (Run Tests is empty); the tests and scripts parse, `npx tsc --noEmit` passes, and `darkTwinOf` maps Yes, No and the palette as expected.  
- `COLOR-CONTRAST.md` Result colours; `tasks.md` T062.  

## TWEAK29 White Text On Some Dark Bars  
[X] Resolved  
[ ] Run Tests  

We tested the font color for some of the colors in the dark palette.  

For the following colors, a white font shows up better:   
export const AFFIRMATIVE_COLOR_DARK: BarPaletteColor = { name: "forestgreen", hex: "#009932" };
export const NEGATIVE_COLOR_DARK: BarPaletteColor = { name: "red", hex: "#F91010" };

  { name: "fuchsia", hex: "#FF03D6" },
  { name: "dodgerblue", hex: "#2A86FF" },
  { name: "mediumorchid", hex: "#D152D1" },
  { name: "orangered", hex: "#FF6601" },
  { name: "mediumspringgreen", hex: "#02F2A4" },
  { name: "greenyellow", hex: "#82DB00" },

### RECOMMENDATION

**White cannot be used on these colours as they are: none of them reaches the 4.5:1 that text on a bar's fill must have (R7, WCAG AA).**  
That is why the card picks black for them today (black on each is 5.1:1 or more); the white overrides already listed for `#F91010` and `#FF6601` are refused for the same reason.  

| Dark colour | White on it | Black on it | A darker shade where white reaches 4.5:1 | White on the shade | Shade on the card |
|---|---|---|---|---|---|
| Yes "#009932" | 3.75 | 5.60 | "#00872C" | 4.66 | 3.50 |
| No "#F91010" | 4.11 | 5.11 | "#EC0606" | 4.57 | 3.58 |
| fuchsia "#FF03D6" | 3.37 | 6.24 | "#D900B6" | 4.54 | 3.60 |
| dodgerblue "#2A86FF" | 3.53 | 5.95 | "#006EFE" | 4.50 | 3.63 |
| mediumorchid "#D152D1" | 3.60 | 5.84 | "#C434C4" | 4.53 | 3.61 |
| orangered "#FF6601" | 2.94 | 7.15 | "#C84F00" | 4.59 | 3.56 |
| mediumspringgreen "#02F2A4" | 1.47 | 14.24 | "#01855A" | 4.66 | 3.51 |
| greenyellow "#82DB00" | 1.74 | 12.08 | "#4F8400" | 4.53 | 3.61 |

Each shade keeps the colour's hue and saturation and only lowers its lightness until white reaches 4.5:1; every shade still stands out from the Dark card at 3:1 or more.  
With the shades, no two Dark palette colours are closer than ΔE 13, and Dark Yes and No stay at least ΔE 20 from every palette colour.  

**Options**

- **A** _(recommended)_: use the darker shades, with white text.  
  - `pollCard.js` and `barPalette.ts`: the eight Dark colours above replaced by their shades (both copies, Yes and No included), each renamed to its nearest CSS name.  
  - `TEXT_ON_FILL_OVERRIDES`: the eight shades listed with white, because at 4.5–4.7:1 white is only just below black, and without the override the card would still pick black.  
  - Tests: those eight Dark bars draw white text; the existing checks (text ≥ 4.5:1, fill ≥ 3:1, ΔE 13) cover the rest.  
  - <u>Pros</u>: white text, readable, and still AA.  
  - <u>Cons</u>: the eight bars are noticeably darker in Dark, mediumspringgreen and greenyellow most of all (to sea green and olive green).  
- **B**: keep the colours and force white anyway, by relaxing the 4.5:1 rule for these overrides.  
  - <u>Pros</u>: the colours stay as you chose them.  
  - <u>Cons</u>: fails WCAG AA for text on these bars (down to 1.5:1 on mediumspringgreen), and breaks R7 and the Required checks of `tests/color-contrast.test.ts`; not recommended.  
- **C**: change nothing; these bars keep black text, which is the higher-contrast choice on all eight.  

Type or Say "tweak a" (or b, c) to have one implemented.  

### ACCEPTED RECOMMENDATION

Option A, accepted by "tweak a, for all the suggested darker colors except leave "#02F2A4" as it is" 2026-11-23 21:06.  

- `src/public/pollCard.js` and `src/polls/barPalette.ts` (both copies), each darkened colour renamed to its nearest CSS name:
  - Yes forestgreen `#009932` → `#00872C`; No red `#F91010` → `#EC0606`;  
  - fuchsia `#FF03D6` → mediumvioletred `#D900B6`;  
  - dodgerblue `#2A86FF` → royalblue `#006EFE`;  
  - mediumorchid `#D152D1` → mediumorchid `#C434C4`;  
  - orangered `#FF6601` → chocolate `#C84F00`;  
  - greenyellow `#82DB00` → olivedrab `#4F8400`;  
  - mediumspringgreen `#02F2A4` left as it is, so its bars keep black text (white on it is 1.47:1).  
- `TEXT_ON_FILL_OVERRIDES` in `pollCard.js`: the seven new colours listed with white; checked in a browser copy of the script, each Dark bar now draws white text.  
  The closest pair in the Dark palette is now mediumvioletred and mediumorchid, ΔE 13.6 (the minimum is 13).  
- `tests/color-contrast.test.ts`: the seven Dark bars draw their new colour with white text, and mediumspringgreen keeps black.  
- Written, not run (Run Tests is empty); the test parses and `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Result colours; `tasks.md` T063.  

## TWEAK30 Selected Vote Row In Its Bar Colour  
[X] Resolved  
[ ] Run Tests  

On the Voting face,  
when a choice is selecrted, render the entire bar using the color that appears on the front face.  

When a choice is not selected, keep it as it now.

### RECOMMENDATION

The voting face builds its rows in `renderVotingOptions` (`src/public/pollCard.js`); a selected row today is amber (`--choice-selected`) with an amber ring.  
The front face's bar colours come from one assignment, `resultColors()`, which the results graph already reads.  

- **Recommendation**: hand each ballot row its choice's colour from `resultColors()` and draw a selected row exactly as its bar's fill.  
  - Each row gets `--bar-fill`, `--bar-ink-on-fill` and their `-dark` twins, worked out by the same `barColorsOf` as the bars, so the selected row matches the bar in Light and in Dark (including the Dark twins).  
  - `pollCard-m3.css`: a selected row's background is the bar's fill; its label, radio dot and checkbox take the bar's text-on-fill colour (black or white); the amber ring goes.  
  - A row with no bar colour falls back to today's amber, so nothing breaks if a colour is missing.  
  - Unselected rows are unchanged.  
  - Contrast: the label on the selected row is now ≥ 4.5:1 (the bar's text-on-fill rule, WCAG AA) instead of the 7:1 house rule for the amber row; `COLOR-CONTRAST.md`'s house rules say so.  
    The selected fill against an unselected row can be as low as 2.58:1 (Light) and 2.37:1 (Dark), below 3:1, so the selection is also carried by the filled radio dot or check mark, which is ≥ 4.5:1 on the fill.  
  - Test in `tests/client-wide-card.test.ts`; `tasks.md` T064.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 21:13.  

- `src/public/pollCard.js`: `renderVotingOptions` takes `colorOf(item)` and sets the four bar properties on each row; `renderBallot` passes the hex for each choice id from `resultColors()`.  
- `src/public/pollCard-m3.css`: `--vote-selected-fill` and `--vote-selected-ink` on every vote row (the bar's colours, or amber without one; the `-dark` ones under `<html data-theme="dark">`);
  the selected row, its label, radio and checkbox use them; the amber ring is removed.  
- `tests/client-wide-card.test.ts`: "a selected choice on the voting side is drawn in the colours of its bar on the results side, in both schemes".  
- `COLOR-CONTRAST.md` house rules; `tasks.md` T064.  
- Written, not run (Run Tests is empty); the script and the test parse.  

## TWEAK31 White Text On No And Olive In Light  
[X] Resolved  
[ ] Run Tests  

In the light color scheme, the 
NEGATIVE_COLOR
gets black text. 
The following screenshot shows that white text is much easier to read:  

![alt text](image-10.png)  

Same for:  
  { name: "olive", hex: "#817F26" },

### RECOMMENDATION

**The same limit as TWEAK29, in Light: white on these two colours is below the 4.5:1 that text on a bar's fill must have, so the card picks black.**  
`#F91010` is already listed with white in `TEXT_ON_FILL_OVERRIDES`, and the override is refused for that reason.  

| Light colour | White on it | Black on it | Shade where white reaches 4.5:1 | White on the shade |
|---|---|---|---|---|
| No red `#F91010` | 4.11 | 5.11 | "#EC0606" (the Dark No) | 4.57 |
| olive `#817F26` | 4.20 | 5.00 | "#7B7924" | 4.56 |

Both shades are barely different to the eye (same hue, slightly darker), and stand out from the white card at 4.5:1.  
Other Light colours that are listed with white but fall short (`#C8468B` 4.46, `#0695F5`, `#399FA2`, `#FF6601`) are left as they are.  

**Options**

- **A** _(recommended)_: draw the two colours in Light from the darker shade, keeping the stored colour.  
  - `pollCard.js`: a small Light "drawn as" map, `#F91010` → `#EC0606` and `#817F26` → `#7B7924`, used by the bars in Light before the usual fill, track and text rules (as `DARK_TWINS` is in Dark); both shades listed with white.  
  - The palette, the stored colours, the server and the colour picker are untouched; polls that chose either colour get the change too.  
  - The results graph's Light line stays the stored colour (a line needs only 3:1, and the two differ by very little).  
  - Test in `tests/color-contrast.test.ts`: No and olive draw the shade with white text in Light.  
  - <u>Pros</u>: no hex changes anywhere; about 10 lines.  
  - <u>Cons</u>: one more mapping between a stored colour and what is drawn.  
- **B**: change the Light palette itself: No `#F91010` → `#EC0606`, olive `#817F26` → `#7B7924`, in `pollCard.js` and `barPalette.ts`, with white overrides.  
  - <u>Pros</u>: what is stored is what is drawn; the picker and the graph match exactly.  
  - <u>Cons</u>: polls that already stored `#F91010` or `#817F26` keep them, drawn with black text and no Dark twin; about 50 test references to `#F91010` change.  
- **C**: change nothing; black stays, the higher-contrast choice on both.  

Type or Say "tweak a" (or b, c) to have one implemented.  

### ACCEPTED RECOMMENDATION

Option B, accepted by "tweak b" 2026-11-23 21:24.  

- `src/public/pollCard.js` and `src/polls/barPalette.ts`: No (`SEMANTIC_NEGATIVE_COLOR`, `NEGATIVE_COLOR`) `#F91010` → `#EC0606`, now the same as Dark No;
  olive `#817F26` → `#7B7924` (still nearest to olive; its Dark twin stays olivedrab `#4F8400`).  
- `TEXT_ON_FILL_OVERRIDES`: `#F91010` removed (`#EC0606` was already listed with white), `#7B7924` added with white.  
  Checked in a browser copy of the script: both draw white text in Light and Dark; the Light palette's closest pair is unchanged (ΔE 14.0).  
- Polls that already stored `#F91010` or `#817F26` keep them (the server accepts a poll's own stored colours); they are drawn from themselves, with black text and no Dark twin.  
- Tests: every `#F91010` in `tests/` became `#EC0606` (11 files); `tests/client-bar-colours.test.ts`'s white-text list follows the overrides; `tests/color-contrast.test.ts` keys olive's Dark twin on `#7B7924` and checks that No and olive draw white text in Light.  
- Written, not run (Run Tests is empty); the tests parse, the script parses, `npx tsc --noEmit` passes.  
- `COLOR-CONTRAST.md` Result colours; `tasks.md` T065.  

## TWEAK32 Old Red Still Draws Black Text  
[X] Resolved  
[ ] Run Tests  

The new semantic red color 
`#EC0606` 
is still rendering black text.  
Hard to read. 







### RECOMMENDATION

**`#EC0606` itself draws white text: a semantic No (a choice labelled No, Disagree, Nope, …) gets `#EC0606` and white, in Light and Dark (checked in a browser copy of `pollCard.js`).**  
The black text comes from a poll that stored the old red: the local database has one choice with a colour of `#F91010`, poll `123` (choice "No", id `44aa70d8-…`).  
A colour the creator picked is stored and wins over the semantic colour, so that bar is still drawn from `#F91010`, with black text and no Dark twin.  
This is the cost of TWEAK31's option B; the same happens to any poll that stored olive `#817F26`, and to production polls that stored either colour.  

**Options**

- **A** _(recommended)_: draw a retired colour as its replacement.  
  - `pollCard.js`: a small `RETIRED_COLORS` map, `#F91010` → `#EC0606` and `#817F26` → `#7B7924`, applied where a stored colour is read (`manualColorOf`), so bars, the voting face, the results graph and the Dark twin all follow.  
  - Nothing stored changes; the server still accepts the old colour for polls that have it.  
  - The admin card's colour dot for such a choice still shows the old hex (its page does not load `pollCard.js`); re-picking red there stores the new one.  
  - The list is where future palette changes add their old colours too.  
  - Test in `tests/color-contrast.test.ts`: a stored `#F91010` and `#817F26` draw as the new colours with white text, and map to the new colours' Dark twins.  
- **B**: rewrite the stored colours with a migration (`#F91010` → `#EC0606`, `#817F26` → `#7B7924` in `choices` and `pending_update`).  
  - <u>Pros</u>: stored is drawn; the admin card shows the right swatch.  
  - <u>Cons</u>: a migration for a colour change; each changed poll's cached projection (`poll:<pid>`) must be forgotten as well, or it keeps the old colour until it expires.  
- **C**: fix poll `123` by hand: open it in the admin wizard and pick red again (stores `#EC0606`).  
  - <u>Pros</u>: no code.  
  - <u>Cons</u>: covers only this one poll in this database.  

Type or Say "tweak a" (or b, c) to have one implemented.  

### ACCEPTED RECOMMENDATION

Option C, accepted by "tweak c" 2026-11-23 21:37.  

- No code, test or artifact changes.  
- The developer fixes poll `123` in the admin wizard: Colors, choice "No", pick red again (stores `#EC0606`), then Save or Publish.  
- Any other poll, here or in production, that stored `#F91010` or `#817F26` keeps black text until its colour is picked again.  

## TWEAK33 Grey Notes And Read More Button  
[X] Resolved  
[ ] Run Tests  

When a Poll Card has notes,  
and the front face of the card shows the first two lines of the notes,  
change the fill of class="poll-notes" to  
#E0E0E0

Also, render the poll-notes-more button with the same fill color (#E0E0E0)  
when not mouseover.  

When mouseover, keep the same color as now.  

Finally, change the poll-notes-more button's text to:  
"Read more..."  
(without the "V" chevron)

### RECOMMENDATION

The notes box (`.poll-notes`) and its button (`.poll-notes-more`) are styled in `src/public/pollCard-m3.css`, and the button is written in `src/public/pollCard.js`.  

- **Recommendation**: a new token, `--poll-notes-background`, in both alias blocks of `m3-tokens.css`, used by both the notes and Read more.  
  - Light: `#E0E0E0`, as asked.  
  - Dark: unchanged (`--md-sys-color-surface-container-low`, `#181D19`); `#E0E0E0` behind Dark's light text would be unreadable.  
  - Read more's fill is the same token, so it blends into the notes until hovered.  
  - On hover it keeps exactly the fill it has today: 16% primary over `--md-sys-color-surface-container-low` (`#D1DDD3` in Light).  
    Mixing over the new grey instead would drop its green text to 3.95:1; the old fill keeps 4.60:1.  
  - The button reads "Read more..." with no chevron, on the wide and the phone card.  
  - Contrast in Light: the notes' text 12:1 or more on `#E0E0E0`, Read more's green text 4.88:1; two Required pairs added to `COLOR-CONTRAST.md` so the guideline test checks them in both schemes.  
  - The grey box is close to the white card (1.32:1); it is a background, not a boundary, so no 3:1 rule applies.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 21:50.  

- `src/public/m3-tokens.css`: `--poll-notes-background` (`#E0E0E0` Light; `var(--md-sys-color-surface-container-low)` Dark).  
- `src/public/pollCard-m3.css`: `.poll-notes` and `.poll-notes-more` use it; `.poll-notes-more:hover` is `color-mix(in srgb, var(--md-sys-color-primary) 16%, var(--md-sys-color-surface-container-low))`; the chevron's rule is removed.  
- `src/public/pollCard.js`: the button's text is "Read more..." and its chevron is removed.  
- `COLOR-CONTRAST.md`: Required pairs `--md-sys-color-on-surface` and `--md-sys-color-primary` on `--poll-notes-background` (4.5, both); the Change log row.  
- `tests/client-poll-notes.test.ts`: the button's text, no chevron, the fills, the hover and the token.  
- Written, not run (Run Tests is empty); the script and the test parse.  
- `tasks.md` T066.  

## TWEAK34 Two And A Half Lines Of Notes  
[X] Resolved  
[ ] Run Tests  
Looks good.

Now I would like to try rendering up to two and a half lines of text.  
In other words, the third line of text would stop halfway and then render the three dots ("...") to indicate truncation if there is more text in the notes.  

Also, clicking anywhere in poll-notes will behave just as if "Read more..." was clicked.  

### RECOMMENDATION

The notes are clamped by `-webkit-line-clamp:2` on `.poll-notes-text` (`src/public/pollCard-m3.css`); the browser's clamp can only end a full line, so the half line needs a known layout technique.  

- **Recommendation**: clamp to three lines and, only when the notes overflow, take the right half of the third line away with a float, so the clamp's ellipsis falls halfway along it, at a word boundary.  
  - A zero-width spacer floats right at the full height minus one line (`.poll-notes-text::before`), and a half-width float (`.poll-notes-cut`) clears it, landing on the last line; the text wraps around it.  
    The spacer's 100% height needs the text box to be a flex item, hence a `.poll-notes-frame` wrapper.  
  - The cut applies only to notes that overflow (`is-clipped`, measured without the cut), so short notes keep full-width lines.  
  - The ellipsis is the browser's "…" character (what the clamp draws), not three full stops.  
  - The notes HTML moves into a child, `.poll-notes-body`, beside the cut.  
  - The phone card keeps its one full line, with Read more beside it, and no cut.  
  - A click anywhere in the notes opens the maximized view at the notes, as Read more does (the phone already did this; now the wide card does too).  
  - Tests in `tests/client-poll-notes.test.ts` and `tests/client-wide-card.test.ts`; `tasks.md` T067.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-23 21:56.  

- `src/public/pollCard.js`: the notes markup is `.poll-notes-frame` > `.poll-notes-text` > `.poll-notes-cut` and `.poll-notes-body`; `setNotes` fills `.poll-notes-body`; `decideNotesMore` measures without the cut and sets `is-clipped`; a click on the notes always opens the maximized notes.  
- `src/public/pollCard-m3.css`: three lines; the spacer and the half-width cut while `is-clipped`; the notes show a pointer.  
- `src/public/phone-card-m3.css`: the frame takes the text's flex place; one line; no cut.  
- `tests/client-poll-notes.test.ts`: the notes HTML is read from `.poll-notes-body`; `is-clipped` follows overflow; the sheets' three lines, spacer, cut and phone rule.  
- `tests/client-wide-card.test.ts`: a click in the notes opens the maximized notes (it used to open nothing).  
- Written, not run (Run Tests is empty); the script and the tests parse.  
  The half line depends on the browser's layout, which the jsdom tests cannot see: worth a look in Chrome, Firefox and Safari.  

## TWEAK35 CrowdPoll Green Shade Constants  
[-] Resolved in next TWEAK  
[ ] Run Tests  

As we work towards much greater consistency in the use of color branding across the application,  
we have identified 12 color shades that we will use.  
They are all percentage-based lightened versions of the base color `#2C6A46`.  

This tweak will define 12 constants: 
CROWDPOLL_GREEN_0_PERCENT = "#FFFFFF"
CROWDPOLL_GREEN_5_PERCENT = "#F4F8F6"
CROWDPOLL_GREEN_10_PERCENT = "#EAF0ED"
CROWDPOLL_GREEN_20_PERCENT = "#D5E1DA"
CROWDPOLL_GREEN_30_PERCENT = "#C0D2C8"
CROWDPOLL_GREEN_40_PERCENT = "#ABC3B5"
CROWDPOLL_GREEN_50_PERCENT = "#96B5A3"
CROWDPOLL_GREEN_60_PERCENT = "#80A690"
CROWDPOLL_GREEN_70_PERCENT = "#6B977E"
CROWDPOLL_GREEN_80_PERCENT = "#56886B"
CROWDPOLL_GREEN_90_PERCENT = "#417959"
CROWDPOLL_GREEN_100_PERCENT = "#2C6A46"

First, find all uses of the colors above, and replace with the corresponding constant.  

Second, identify all uses of green shades that are between 
#FAFBFA     (2.5% of CROWDPOLL_GREEN_100_PERCENT)
and
#2C6A46     (100% of CROWDPOLL_GREEN_100_PERCENT)
I will then decide if those other green shades should be replaced with the closest defined constant.

### RECOMMENDATION

Recommended 2026-11-24 07:44.  

**First part — the constants and their exact uses.**  
Both options define the twelve shades once, in two places:  

- `src/public/m3-tokens.css`, plain `:root` block: `--crowdpoll-green-0-percent:#FFFFFF;` … `--crowdpoll-green-100-percent:#2C6A46;`.  
  CSS has no constants, so they are custom properties, named as CSS names are (lower case, hyphens).  
  The contrast test already follows `var()` chains, so Frozen colours and Required pairs keep being checked.  
- A new `src/brandColors.ts` exporting `CROWDPOLL_GREEN_0_PERCENT` … `CROWDPOLL_GREEN_100_PERCENT`, for the emails, which can't read CSS custom properties.  

The exact uses of 5% to 100% today, all replaced in both options:  

- `m3-tokens.css`: `--md-sys-color-primary` (100%), `--md-sys-color-surface-container-high` (5%), `--icon-button-background`, `--page-glow-1/2/3-colorNEW`, `--header-glow-left-color` and `--header-glow-right-color` (30%), and Dark's `--md-sys-color-inverse-primary` (100%).  
- `src/email/templates.ts`: `PRIMARY` (100%).  
- `tests/m3-assets.test.ts` pins `--icon-button-background:#C0D2C8;`, so that test changes to the `var()`.  

The emails' HTML stays byte for byte the same (same values), so their fixtures don't change.  

The choice is what to do with white (`#FFFFFF`, 0%), which is used 50 times, mostly as plain white rather than as a green shade:  

- **Option A** _(recommended)_: use the 0% constant only where white is a CrowdPoll surface: `--md-sys-color-surface`, `--paper`, `--paper-raised`, `--header-paper-raised` and `--header-paperNEW` in `m3-tokens.css`, and the email's card background.  
  Leave white as `#FFFFFF` where it is text on a fill or a third party's brand:  
  - the `on-*` text roles (`on-primary`, `on-secondary`, `on-tertiary`, `on-error`, `--on-choice-selected`) and the email's `ON_PRIMARY`;  
  - the bar text colours in `pollCard.js` (`TEXT_ON_FILL_OVERRIDES`, the black or white choice);  
  - the Google, Microsoft and Apple sign-in buttons (their brand rules fix the white);  
  - the SVG icon fills in `index.html`;  
  - the legacy palettes in `tabs.css`, `pollCard.css` and `site.css`, which are shadowed by `m3-tokens.css` and not edited (R1).  
  - Pros: the constant marks where the brand green family is meant, and "white text for contrast" stays readable as such.  
  - Cons: not every `#FFFFFF` in the code becomes the constant.  
- **Option B**: replace every `#FFFFFF` and `#fff` with the 0% constant, as the requirement reads literally.  
  - Pros: no literal white left anywhere.  
  - Cons: the third-party sign-in buttons and the black or white text choice would name a green shade for what is really "white".  
    `pollCard.js` would need its own JS copy of the constant, kept in step with the CSS by a test.  

Either option adds a test in `tests/color-contrast.test.ts`.  
It checks that the twelve custom properties hold the listed values, and that no `src/public` sheet spells out a 5%–100% shade except where it is defined.  
It also adds a "CrowdPoll green shades" table and a Change log row to `COLOR-CONTRAST.md`, and a task to `tasks.md`.  

**Second part — the other green shades, for your decision (nothing is changed yet).**  
Found by a scan of `src/` (vendor scripts and fonts left out).  
A "green shade" here means green is the strongest channel, the hue is 80°–170°, and the brightness lies between `#2C6A46` and `#FAFBFA`.  
They are listed nearest first, with the CIE76 distance (ΔE) to the closest constant.  
A ΔE below about 2 is hard to see, and above about 10 it is a clearly different colour.  
Chroma near 0 is a grey with a green tint (Material's neutral tones), and a high chroma is a real green.  

| Shade | Chroma | Nearest constant (ΔE) | Where (scheme) | Note |
|---|---|---|---|---|
| `#F7F8F5` | 2 | 5% (1.2) | `pollCard.css:391`, `site.css:180` | text on a dark fill |
| `#EAEFE8` | 4 | 10% (2.1) | `m3-tokens.css:25` `surface-container` (Light) | vote rows' unselected fill |
| `#F1F3EE` | 3 | 10% (2.2) | `m3-tokens.css:24` `surface-container-low` (Light); legacy `--paper` in `pollCard.css`, `site.css`, `tabs.css` | the legacy copies are shadowed |
| `#EDF2EB` | 4 | 10% (2.2) | `m3-tokens.css:32` `inverse-on-surface` (Light) | text on the inverse surface |
| `#DFE4DD` | 4 | 20% (2.9) | `m3-tokens.css:27` `surface-container-highest` (Light); `:123` `on-surface` and `:132` `inverse-surface` (Dark) | Light's bar track; Dark's body text |
| `#D8DCD3` | 5 | 20% (3.3) | legacy `--line` in `pollCard.css`, `site.css`, `tabs.css` | shadowed |
| `#E5EAE2` | 5 | 10% (3.4) | `m3-tokens.css:85` `--header-paper` (Light) | not drawn while `--header-paperNEW` wins |
| `#E0E3DB` | 4 | 20% (3.5) | `src/email/templates.ts:82` | email footer rule |
| `#DDE1D6` | 6 | 20% (3.5) | legacy `--track` in `pollCard.css` | shadowed |
| `#C0C9C0` | 6 | 30% (4.1) | `m3-tokens.css:29` `outline-variant` (Light); `:124` `on-surface-variant` (Dark) | Dark's muted text |
| `#B6CCB9` | 13 | 40% (4.2) | `m3-tokens.css:112` `secondary` (Dark) |  |
| `#C3C8BC` | 7 | 30% (5.5) | `site.css:162` | text colour |
| `#B7BDB5` | 5 | 40% (7.4) | `pollCard.css:358`, `site.css:90` | borders |
| `#D1E8D5` | 13 | 20% (7.6) | `m3-tokens.css:13` `secondary-container` (Light); `:115` `on-secondary-container` (Dark) |  |
| `#9AA197` | 6 | 50% (11.3) | `site.css:276`, `site.css:761`; `header-tab-bar-m3.css:110` | the last is a selector matching an icon's stroke, not a colour: it must stay |
| `#1F8A6B` | 38 | 90% (12.4) | `pollCard.css:452` | the Live bars' third bar |
| `#3A8C5D` | 40 | 90% (13.0) | `back-to-top-m3.css:13` | Back to top button fill, white icon |
| `#8A938B` | 6 | 60% (14.2) | `m3-tokens.css:129` `outline` (Dark) |  |
| `#919790` | 5 | 50% (14.3) | `m3-tokens.css:45` `--line` (Light) |  |
| `#8E918F` | 2 | 50% (17.6) | `card-shell-m3.css:278` (Dark) | Google button border: brand, leave |
| `#717971` | 6 | 70% (18.8) | `m3-tokens.css:28` `outline` (Light) | needs 3:1 on the card |
| `#6B7268` | 7 | 70% (19.9) | legacy `--muted` in `pollCard.css`, `site.css`, `tabs.css` | shadowed |
| `#94D5A8` | 34 | 50% (20.7) | `m3-tokens.css:33`, `:108`, `:184` | **Frozen** brand colour (Dark primary) |
| `#747775` | 2 | 70% (22.3) | `card-shell-m3.css:247` | Google button border: brand, leave |
| `#5C6058` | 5 | 80% (24.6) | `src/email/templates.ts:8` `MUTED` | email small text |
| `#AFF1C3` | 34 | 40% (25.7) | `m3-tokens.css:9`, `:111` | **Frozen** brand colour (primary container) |
| `#00872C` | 64 | 100% (34.0) | `barPalette.ts:56`, `pollCard.js:130`, `:438` | result palette: Dark Yes |
| `#4F8400` | 65 | 100% (40.9) | `barPalette.ts:51`, `pollCard.js:59`, `:445` | result palette: olivedrab (Dark) |
| `#3FB34F` | 67 | 100% (43.8) | `app.js:220`, `app.js:221` | default avatar figure |
| `#02F2A4` | 70 | 70% (54.9) | `barPalette.ts:50`, `pollCard.js:58` | result palette: mediumspringgreen |
| `#06D400` | 104 | 100% (81.4) | `pollCard.js:433` | text override for a palette colour |

Notes for the decision:  

- The Frozen rows ("#94D5A8", "#AFF1C3") can't change unless the Frozen colours table of `COLOR-CONTRAST.md` changes too.  
- The result palette rows must stay at least ΔE 13 apart from each other, with readable text; replacing them is a palette decision, not a shade one.  
- The text and outline roles (`on-surface`, `on-surface-variant`, `outline`, `--line`, `MUTED`) carry contrast minimums; the contrast test would flag a replacement that falls short.  
- The legacy rows are shadowed by `m3-tokens.css` and never drawn, so replacing them changes nothing on screen.  



### ACCEPTED RECOMMENDATION

Marked resolved by the developer 2026-11-24 07:59: resolved in the next TWEAK.  

- No code, test or artifact was changed for this tweak; neither option was applied.  
- The recommendation and the Part 2 table above stay as the record for the next tweak.  

## TWEAK36 Apply The CrowdPoll Green Shades  
[X] Resolved  
[ ] Run Tests  

**RESPONSE 1. **  
Regarding this:  
```
The exact uses of 5% to 100% today, all replaced in both options:  

- `m3-tokens.css`
`--md-sys-color-primary` (100%)
`--md-sys-color-surface-container-high` (5%)
`--icon-button-background`
`--page-glow-1/2/3-colorNEW`
`--header-glow-left-color`
`--header-glow-right-color` (30%)
 Dark's `--md-sys-color-inverse-primary` (100%).  
- `src/email/templates.ts`: `PRIMARY` (100%).  
- `tests/m3-assets.test.ts` pins `--icon-button-background:#C0D2C8;`, so that test changes to the `var()`.  
```

These color definitions use hex values. Can they be changed to use a variable defined in one place (or 2 places since client and server code need their own copies)? 
For example, in `m3-tokens.css`, currently it isn't clear that `--md-sys-color-primary` corresponds to the 100% green constant:
```css
--md-sys-color-primary:#2C6A46;
```

If that is not practical, then a comment on the line would be great:  
```
--md-sys-color-primary:#2C6A46;   /* CROWDPOLL_GREEN_100_PERCENT */
```
and then use `var(--md-sys-color-primary)` wherever the primary color is needed, instead of repeating the hex value.

**RESPONSE 2.**  
Please explain this more:
```
The emails' HTML stays byte for byte the same (same values), so their fixtures don't change.  
```

**RESPONSE 3.**  
My mistake.   
Ignore white.   

**RESPONSE 4.**  

**Second part — the other green shades, for your decision (nothing is changed yet).**  
Found by a scan of `src/` (vendor scripts and fonts left out).  
A "green shade" here means green is the strongest channel, the hue is 80°–170°, and the brightness lies between `#2C6A46` and `#FAFBFA`.  
They are listed nearest first, with the CIE76 distance (ΔE) to the closest constant.  
A ΔE below about 2 is hard to see, and above about 10 it is a clearly different colour.  
Chroma near 0 is a grey with a green tint (Material's neutral tones), and a high chroma is a real green.  

| Shade | Chroma | Nearest constant (ΔE) | Where (scheme) | Note |
|---|---|---|---|---|
```
| "#F7F8F5" | 2 | 5% (1.2) | `pollCard.css:391`, `site.css:180` | text on a dark fill |
```
Set to #ffffff

```
| "#EAEFE8" | 4 | 10% (2.1) | `m3-tokens.css:25` `surface-container` (Light) | vote rows' unselected fill |
```
set to CROWDPOLL_GREEN_10_PERCENT

```
| "#F1F3EE" | 3 | 10% (2.2) | `m3-tokens.css:24` `surface-container-low` (Light); legacy `--paper` in `pollCard.css`, `site.css`, `tabs.css` | the legacy copies are shadowed |
| "#EDF2EB" | 4 | 10% (2.2) | `m3-tokens.css:32` `inverse-on-surface` (Light) | text on the inverse surface |
| "#E5EAE2"  | 5 | 10% (3.4) | `m3-tokens.css:85` `--header-paper` (Light) | not drawn while `--header-paperNEW` wins |
```
set to CROWDPOLL_GREEN_10_PERCENT

```
| "#DFE4DD" | 4 | 20% (2.9) | `m3-tokens.css:27` `surface-container-highest` (Light); `:123` `on-surface` and `:132` `inverse-surface` (Dark) | Light's bar track; Dark's body text |
| "#D8DCD3" | 5 | 20% (3.3) | legacy `--line` in `pollCard.css`, `site.css`, `tabs.css` | shadowed |
| "#E0E3DB" | 4 | 20% (3.5) | `src/email/templates.ts:82` | email footer rule |
| "#DDE1D6" | 6 | 20% (3.5) | legacy `--track` in `pollCard.css` | shadowed |
| "#D1E8D5" | 13 | 20% (7.6) | `m3-tokens.css:13` `secondary-container` (Light); `:115` `on-secondary-container` (Dark) |  |
```
Set to CROWDPOLL_GREEN_20_PERCENT

```
| "#C0C9C0" | 6 | 30% (4.1) | `m3-tokens.css:29` `outline-variant` (Light); `:124` `on-surface-variant` (Dark) | Dark's muted text |
| "#C3C8BC" | 7 | 30% (5.5) | `site.css:162` | text colour |
```
Set to CROWDPOLL_GREEN_30_PERCENT


```
| "#B6CCB9" | 13 | 40% (4.2) | `m3-tokens.css:112` `secondary` (Dark) |  |
| "#B7BDB5" | 5 | 40% (7.4) | `pollCard.css:358`, `site.css:90` | borders |
```
Set to CROWDPOLL_GREEN_40_PERCENT


```
| "#9AA197" | 6 | 50% (11.3) | `site.css:276`, `site.css:761`; `header-tab-bar-m3.css:110` | the last is a selector matching an icon's stroke, not a colour: it must stay |
| "#919790" | 5 | 50% (14.3) | `m3-tokens.css:45` `--line` (Light) |  |
| "#8E918F" | 2 | 50% (17.6) | `card-shell-m3.css:278` (Dark) | Google button border: brand, leave |
```
Set to CROWDPOLL_GREEN_50_PERCENT

```
| "#8A938B" | 6 | 60% (14.2) | `m3-tokens.css:129` `outline` (Dark) |  |
| "#717971" | 6 | 70% (18.8) | `m3-tokens.css:28` `outline` (Light) | needs 3:1 on the card |
| "#6B7268" | 7 | 70% (19.9) | legacy `--muted` in `pollCard.css`, `site.css`, `tabs.css` | shadowed |
| "#747775" | 2 | 70% (22.3) | `card-shell-m3.css:247` | Google button border: brand, leave |
| "#5C6058" | 5 | 80% (24.6) | `src/email/templates.ts:8` `MUTED` | email small text |
```
Set to CROWDPOLL_GREEN_70_PERCENT

```
| "#1F8A6B" | 38 | 90% (12.4) | `pollCard.css:452` | the Live bars' third bar |
| "#3A8C5D" | 40 | 90% (13.0) | `back-to-top-m3.css:13` | Back to top button fill, white icon |
```

**RESPONSE 5.**

```
Notes for the decision:  

- The Frozen rows ("#94D5A8", "#AFF1C3") can't change unless the Frozen colours table of `COLOR-CONTRAST.md` changes too.  
```
I will deal with this in a subsequent TWEAK.  


```
| "#3FB34F" | 67 | 100% (43.8) | `app.js:220`, `app.js:221` | default avatar figure |
```
I will address the colors in the logo in a subsequent TWEAK.

### RECOMMENDATION

Recommended 2026-11-24 09:15.  

**Answer to RESPONSE 1 — yes, each hex is written in one place per side.**  

- `m3-tokens.css` defines the shades once, in its plain `:root` block, e.g. `--crowdpoll-green-100-percent:#2C6A46;`.  
- Every role then names the shade instead of repeating the hex, so it is clear which shade it is:  
  `--md-sys-color-primary:var(--crowdpoll-green-100-percent);`  
- The rest of the site already reads `var(--md-sys-color-primary)` and is unchanged; `#2C6A46` is not repeated anywhere else in the browser code.  
- The server's copy is a new `src/brandColors.ts` (`CROWDPOLL_GREEN_5_PERCENT` … `CROWDPOLL_GREEN_100_PERCENT`), used by the emails: an email can't read CSS custom properties, so its styles need the hex itself.  
- A new test checks that the two copies hold the same values, as `tests/bar-palette.test.ts` does for the result palette.  
- With white ignored (RESPONSE 3), there are eleven shades, 5% to 100%, and no 0% constant.  

**Answer to RESPONSE 2 — the email fixture.**  

- `tests/email-layout.test.ts` has a test, "leaves every existing message exactly as it was before the change", that compares every email's full HTML with a saved copy, `tests/fixtures/email-messages-before-heading-line-2.json`.  
- Writing `PRIMARY = CROWDPOLL_GREEN_100_PERCENT` instead of `"#2C6A46"` gives the same HTML, so that saved copy would still match.  
- RESPONSE 4 does change two email colours (the footer rule `#E0E3DB` and possibly `MUTED`), so the saved copy is updated: the same hex strings replaced in it, nothing else.  

**The replacements (RESPONSE 4), checked against the Required pairs of `COLOR-CONTRAST.md`.**  
A scratch script recomputed every Required pair with the new values: all 25 pairs that change still pass.  
The closest calls are both Light `outline` roles (`--md-sys-color-outline`, `--choice-edge`), 4.49 → 3.31:1 against a minimum of 3, and Light `--line`, 2.99 → 2.23:1 within its 1.5–3 band.  

Applied in both options:  

- `#F7F8F5` → `#FFFFFF` (white, written as is): `site.css:180`, `pollCard.css:391`.  
- 10%: Light `surface-container`, `surface-container-low`, `inverse-on-surface`, `--header-paper`.  
- 20%: Light `surface-container-highest`, `secondary-container`; Dark `on-surface`, `inverse-surface`, `on-secondary-container`; the email footer rule.  
- 30%: Light `outline-variant`; Dark `on-surface-variant`; `site.css:162` (`.search-kbd`).  
- 40%: Dark `secondary`; the borders at `pollCard.css:358` and `site.css:90`.  
- 50%: Light `--line`; the text at `site.css:276` and `site.css:761`.  
- 70%: Light and Dark `outline` (Dark's `#8A938B` was nearest 60%; set to 70% as you grouped it).  
- `tests/m3-assets.test.ts`: the pin on `--secondary-container:#D1E8D5;` and `--icon-button-background:#C0D2C8;` follow the `var()`s.  
- `COLOR-CONTRAST.md`: a "CrowdPoll green shades" table, the changed role values, and a Change log row.  
- Left alone, as you said: the Frozen colours (`#94D5A8`, `#AFF1C3`), the logo and avatar greens, white.  
- Left alone because RESPONSE 4 gives no shade for them: `#1F8A6B` (the Live bars) and `#3A8C5D` (Back to top).  

The two options differ only on five rows of your list that I'd keep:  

- **Option A** _(recommended)_: apply the list above and keep these five as they are:  
  - `#8E918F` and `#747775`, the Google sign-in button's borders: Google's brand rules set them.  
  - `#9AA197` in `header-tab-bar-m3.css:110`: it is a selector that finds an icon by its stroke colour, not a colour that is drawn, and `tests/tab-bar-assets.test.ts` pins it.  
    The two `site.css` uses of `#9AA197` do change to 50%.  
  - The email's `MUTED` (`#5C6058`, 13px text): at 70% it falls from 6.42 to 3.31:1 on white, below the 4.5:1 that small text needs.  
    If you want it green, 90% (`#417959`) gives 5.12:1; 80% gives 4.09:1, also too low.  
  - The legacy palettes in `pollCard.css`, `site.css` and `tabs.css` (`--paper`, `--line`, `--track`, `--muted`): `m3-tokens.css` shadows them, so changing them shows nothing, and the plan keeps them unedited (R1).  
  - Pros: every change is visible and keeps its contrast.  
  - Cons: five rows of your list stay as they are.  
- **Option B**: apply your list exactly, those five included.  
  - Pros: every shade you grouped becomes a constant.  
  - Cons: the Google button departs from its brand rules; the email's small grey text drops below 4.5:1; R1 would need rewording; the stroke selector would no longer find its icon unless the icon changes too.  

Noted, not changed in either option: the two `site.css` `#9AA197` text colours are already 2.65:1 on white and become 2.23:1 at 50%.  
`.poll-ballot-rules` (the ballot's small italic rule line) is one of them, drawn with no M3 sheet over it.  

Tests: written, not run (Run Tests is empty); `tasks.md` gets T068.  


### ACCEPTED RECOMMENDATION

Option A accepted by "tweak a" 2026-11-24 09:32.  

- `src/public/m3-tokens.css`: the eleven shades are defined once, `--crowdpoll-green-5-percent` … `--crowdpoll-green-100-percent`, in the plain `:root` block.  
  Every role you grouped now names its shade with `var()`.  
  - Light: `primary` (100%), `surface-container-high` (5%), `surface-container`, `surface-container-low`, `inverse-on-surface` and `--header-paper` (10%), `surface-container-highest` and `secondary-container` (20%), `outline-variant`, `--icon-button-background` and the page and header glows (30%), `--line` (50%), `outline` (70%).  
  - Dark: `inverse-primary` (100%), `on-surface`, `inverse-surface` and `on-secondary-container` (20%), `on-surface-variant` (30%), `secondary` (40%), `outline` (70%).  
- `src/public/site.css` and `src/public/pollCard.css`: the search hint (30%), the focus and vote radio borders (40%), the ballot rules and bookmark icon (50%); the filled pill buttons' text `#F7F8F5` → `#FFFFFF`.  
- `src/brandColors.ts` (new): `CROWDPOLL_GREEN_5_PERCENT` … `CROWDPOLL_GREEN_100_PERCENT`.  
- `src/email/templates.ts`: `PRIMARY` is the 100% constant, and the footer rule is the 20% constant (`#E0E3DB` → `#D5E1DA`).  
  `tests/fixtures/email-messages-before-heading-line-2.json`: that one colour updated in its six messages.  
- Kept, as Option A says: the Google button borders, the `#9AA197` stroke selector, the email's `MUTED`, the legacy palettes, white, the Frozen colours, `#1F8A6B` and `#3A8C5D`.  
- `tests/color-contrast.test.ts`: each shade is defined once and matches `src/brandColors.ts`; no sheet or the email template spells a shade's hex elsewhere; the roles name their shades.  
- `tests/m3-assets.test.ts`: `--icon-button-background` and `--md-sys-color-secondary-container` are pinned to their `var()`.  
- `COLOR-CONTRAST.md`: a "CrowdPoll green shades" section and a Change log entry.  
- `tasks.md` T068.  
- Written, not run (Run Tests is empty); `npx tsc --noEmit` passes and the tests parse.  
  A scratch recomputation of the Required pairs with the new values found all of them passing.  

## TWEAK37 Ignore Legacy Bar Colours  
[X] Resolved  
[ ] Run Tests  

Regarding this comment:  
```
  The server accepts only these when a colour is chosen, and still keeps any colour a poll already has (yellow, plum and the rest of the old list stay drawable).  
```

The app is still in testing.  
There is no need to support any legacy colors.  

If a poll has a legacy color assigned, simply ignore it.

### RECOMMENDATION

Recommended 2026-11-24 11:59.  

A legacy colour is a stored colour that is not in the creator's palette (Yes, No and the fifteen result colours).  
Today the server accepts it back on save, the card draws it, the line graph draws it, and the colour picker shows it as an extra swatch.  

- **Recommendation**: treat a legacy colour as if no colour were stored, so its choice takes its Automatic colour everywhere.  
  - `src/public/pollCard.js`: `manualColorOf` returns a stored colour only when the palette holds it; the cards, the ballot and the vote rows all read it there.  
    The six text colours listed for legacy colours only (`#545454`, `#E3E335`, `#FFFF00`, `#06D400`, `#FF91CB`, `#784315`) leave `TEXT_ON_FILL_OVERRIDES`.  
  - `src/polls/lineGraph.ts`: a series carries a stored colour only when the palette holds it, so the graph falls back to the card's colour.  
  - `src/public/adminCard.js`: the wizard drops a legacy colour when it opens a poll, so the choice shows Automatic; the extra swatch for "a stored colour the palette no longer holds" goes.  
  - `src/polls/service.ts`: a legacy colour sent back for a choice that stores it is saved as Automatic rather than refused (an open browser tab from before still saves); any other colour outside the palette is still refused.  
  - `postman/openapi.json`: the three `colors` descriptions drop "a color the poll already stores".  
  - Tests:  
    - `tests/polls-colors.test.ts`: "a color the poll already stores" becomes "a legacy color": saved as Automatic on save, publish and the colors route; another colour outside the palette is still refused.  
    - `tests/client-admin-wizard.test.ts`: the two extra-swatch tests become "shows a legacy color as Automatic, with no extra swatch" and "saves it as Automatic".  
    - `tests/client-bar-colours.test.ts`: a legacy colour is drawn in its Automatic colour; the listed text colours follow the pruned list.  
    - The line graph test: a legacy series colour is not sent.  
  - Artifacts: `spec.md` FR-010 and `contracts/colors.md` C11 (a stored colour outside the palette is ignored), `COLOR-CONTRAST.md` Change log, `tasks.md` T069.  
  - Stored values are not changed by a migration: a legacy colour stays in the database, ignored, until the poll is saved again.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 12:02.  

- `src/public/pollCard.js`: `CREATOR_PALETTE` (Yes, No and the result colours); `manualColorOf` returns a stored colour only when it is in it, so cards, the ballot and vote rows draw a legacy colour's choice in its Automatic colour.  
  The six text colours listed for legacy colours only left `TEXT_ON_FILL_OVERRIDES`.  
- `src/polls/lineGraph.ts`: a series' colour is null unless the palette holds it.  
- `src/public/adminCard.js`: `storedColors` drops a colour the palette doesn't hold (once `/api/config` has answered), so the choice opens on Automatic; the extra swatch is removed.  
- `src/polls/service.ts`: `checkedColor` saves a legacy colour the poll already stores as Automatic; any other colour outside the palette is still refused with 400.  
- `postman/openapi.json`: the three `colors` descriptions.  
- Tests:  
  - `tests/polls-colors.test.ts`: a legacy colour is saved as Automatic on save, publish and the colors route; another one is refused.  
  - `tests/client-admin-wizard.test.ts`: a legacy colour opens on Automatic, with no swatch of its own, and is saved as Automatic.  
  - `tests/client-bar-colours.test.ts`: a legacy colour is drawn in its Automatic colour; the listed text colours and the delta test's colour (`#FF91CB` → `#EC0606`) follow.  
  - `tests/line-graph-route.test.ts`: a legacy series colour is sent as null.  
  - `tests/client-admin-info.test.ts`: its stored colour is now a palette colour (`#d32f2f` → `#ec0606`).  
  - `tests/color-contrast.test.ts`: the drawn-colour list drops white, `#FFFF00` and `#E3E335`.  
- `spec.md` FR-010, `contracts/colors.md` C11, `COLOR-CONTRAST.md` Change log, `tasks.md` T069.  
- Written, not run (Run Tests is empty); `npx tsc --noEmit` passes and the changed files parse.  

## TWEAK38 Legacy Greens As CrowdPoll Shades  
[X] Resolved  
[ ] Run Tests  

From pollCard.css, these colors are defined:  

  --moss:#3D5A46;
  --moss-dark:#2C4234;
  --line:#D8DCD3;
  --track:#DDE1D6;

Can these colors be defined using one of the PROWDPOLL_GREEN colors?  

### RECOMMENDATION

Recommended 2026-11-24 12:22.  

The four colours are in the legacy `:root` palettes of `pollCard.css`, `site.css` and `tabs.css` (`--track` only in `pollCard.css`).  
They behave differently:  

| Colour | Nearest shade (ΔE) | Drawn? |
|---|---|---|
| `--moss` `#3D5A46` | 100% `#2C6A46` (15.6) | Yes, in Light: `m3-tokens.css` sets it only for Dark (`var(--md-sys-color-primary)`). Avatar icon hover and focus outlines (`site.css`). |
| `--moss-dark` `#2C4234` | 100% `#2C6A46` (23.7) | Yes, both schemes: the header button's legacy hover, the active tab and a pill's text (`site.css`, `tabs.css`). |
| `--line` `#D8DCD3` | 20% `#D5E1DA` (3.3) | No: `m3-tokens.css` sets `--line` (50% in Light) and wins. |
| `--track` `#DDE1D6` | 20% `#D5E1DA` (3.5) | No: `m3-tokens.css` sets `--track` (`surface-container-highest`, 20% in Light) and wins. |

Both moss colours are darker than every CrowdPoll green: the scale ends at 100%, `#2C6A46`, and a ΔE above 10 is a clearly different colour.  
Both are also in the Frozen colours table of `COLOR-CONTRAST.md`, so changing them means changing that table.  

- **Option A** _(recommended)_:  
  - `--moss` becomes the brand green: Light `m3-tokens.css` gets `--moss:var(--md-sys-color-primary);` (100%), as Dark already has, and the legacy copies become `var(--crowdpoll-green-100-percent)`.  
    The avatar hover and focus outlines turn brand green; on white they stay well above 3:1 (6.45:1, from 7.64:1).  
    The Frozen row `--moss` Light changes from `#3D5A46` to `#2C6A46`.  
  - `--moss-dark` stays `#2C4234`: no shade is near it, and as a hover it has to be darker than the 100% green it darkens.  
  - `--line` and `--track` in the legacy palettes name the shades actually drawn: `--line` → 50% and `--track` → 20%, so the legacy copies agree with `m3-tokens.css`.  
    Nothing on screen changes; `#D8DCD3` and `#DDE1D6` leave the code.  
    The plan's R1 ("legacy palettes are shadowed, not edited") gets a note: they may name a CrowdPoll shade.  
  - Pros: one brand green where moss was drawn; no legacy grey-green left; the hover keeps its feedback.  
  - Cons: `--moss-dark` stays outside the shades; the avatar hover and focus rings change shade slightly.  
- **Option B**: all four take their nearest shade: both moss colours 100%, `--line` and `--track` 20%.  
  - Pros: every one of the four is a CrowdPoll green.  
  - Cons: the header button's legacy hover and the active tab's text lose their darker shade (`--moss-dark` at 100% equals the button's own fill); the legacy `--line` (20%) disagrees with the drawn one (50%); both Frozen rows change.  
- **Option C**: leave all four as they are: the moss colours are Frozen and darker than the scale, and `--line` and `--track` are never drawn.  
  - Pros: nothing changes.  
  - Cons: the legacy greys stay in the code.  

Either A or B: tests in `tests/color-contrast.test.ts` (the Frozen table is its data) and `tests/m3-assets.test.ts`; `COLOR-CONTRAST.md` Frozen colours and Change log; `tasks.md` T070.  

### ACCEPTED RECOMMENDATION

Option B accepted by "tweak b" 2026-11-24 12:27.  

- `src/public/pollCard.css`, `src/public/site.css`, `src/public/tabs.css` (legacy `:root` palettes): `--moss` and `--moss-dark` are `var(--crowdpoll-green-100-percent)`; `--line` (all three) and `--track` (`pollCard.css`) are `var(--crowdpoll-green-20-percent)`.  
- `src/public/site.css`: the two focus outlines read `var(--moss)` without the `#3D5A46` fallback.  
- What changes on screen:  
  - Light `--moss` (avatar hover, focus outlines): `#3D5A46` → `#2C6A46`.  
  - `--moss-dark` in both schemes (the header button's legacy hover, the active tab's and a pill's text): `#2C4234` → `#2C6A46`, so the legacy hover no longer darkens the 100% button.  
  - `--line` and `--track` stay as drawn: `m3-tokens.css` still sets them (50% and 20% in Light).  
- `COLOR-CONTRAST.md`: Frozen colours `--moss` Light and `--moss-dark` Light and Dark are `#2C6A46`; the CrowdPoll green shades note; a Change log entry.  
- `research.md` R1: the legacy palettes' one edit, naming a shade.  
- `tests/color-contrast.test.ts`: the legacy palettes name the shades and spell none of the four old hexes; the Frozen rows check the new values.  
- `tasks.md` T070.  
- Not changed: the page glows in `m3-tokens.css` still use `#3D5A46` as their own value.  
- Written, not run (Run Tests is empty); `npx tsc --noEmit` passes and the test parses.  
  A scratch recomputation of the Required pairs found none failing.  

## TWEAK39 Where Eight Light Colour Roles Are Used  
[X] Resolved  
[ ] Run Tests  

```css
:root{
  color-scheme:light;

  --md-sys-color-primary-container:"#AFF1C3";
  --md-sys-color-on-primary-container:"#0D5130";
  --md-sys-color-secondary:"#4F6354";
  --md-sys-color-on-secondary-container:"#374B3D";
  --md-sys-color-on-surface:"#1E2422";
  --md-sys-color-on-surface-variant:"#414942";

  --md-sys-color-inverse-surface:"#2C322D";
  --md-sys-color-inverse-primary:"#94D5A8";
}
```

I am working hard to replace all random colors with one of the CROWDPOLL_GREEN colors,  
or #FFFFFF or #000000.

Please let me know where the colors above are used,  
and I will decide which, if any, CROWDPOLL_GREEN color to use.

### RECOMMENDATION

Recommended 2026-11-24 12:37.  

Where each colour is used in Light, found by a scan of `src/public` that follows the aliases set in `m3-tokens.css` (`--ink`, `--muted` and the others named below).  
Nothing is changed yet: tell me which shade, `#FFFFFF` or `#000000` each should take (or "leave").  
"Needs" is the Required pairs' minimum in `COLOR-CONTRAST.md` for that role in Light; the candidates' ratios are on the backgrounds it is drawn on.  

| Colour | Where it is used | Needs | Nearest (ΔE) | Candidates that pass |
|---|---|---|---|---|
| `primary-container` `#AFF1C3` | 2 places: the "Voted" invitee chip's fill (admin card); the card-shell badge's fill | **Frozen** | 40% (25.7) | must stay unless the Frozen table changes |
| `on-primary-container` `#0D5130` | 2 places: the text on those two fills | **Frozen** | 100% (10.2) | must stay unless the Frozen table changes |
| `secondary` `#4F6354` | 26 places, all **focus rings** (`:focus-visible` outlines): wizard steps, swatches, radios, switches, menus, back arrow, Back to top, header avatar, tabs, line graph, vote bar, Read more, maximized close, dialogs | 3:1 against what it surrounds (not in the table) | 90% (17.7) | 100% (6.45 on white), 90% (5.12), 80% (4.09), black |
| `on-secondary-container` `#374B3D` | 13 places, text and icons on tonal fills: tonal buttons, pressed toggles (notes editor, line graph legend and scale, who-voted segments), the "Invited" chip, an open admin result row, the back arrow, Refresh, the phone vote bar's icon buttons, the Live link | 4.5 on `secondary-container` (20%); 3 on the icon buttons (30%) | 100% (22.3) | 100% (4.79 on 20%, 4.08 on 30%), black; 90% fails (3.80 on 20%) |
| `on-surface` `#1E2422` (also `--ink`, `--header-text`) | About 150 places: the **body text** of every page and card (questions, labels, vote rows, percentages, notes, wizard, admin, settings, dialogs, header search), disabled-state colours, the Dark logo fill, the legacy `--ink` buttons and cookie banner | **7** on the card and on unselected vote rows (10%); 4.5 on the page and notes | black (13.9); 100% (39.6) | **black only** (21 on white, 18.2 on 10%); 100% fails 7:1 (6.45 on white, 5.58 on 10%) |
| `on-surface-variant` `#414942` (also `--muted`, `--tab-text`) | About 95 places: **secondary text** (subtitles, hints, placeholders, counters, status lines, field labels, inactive tabs, table headings, line graph notes and axis text), radio and checkbox rings, icon buttons (maximize, close, avatar) | 4.5 on the card, the page and `surface-container` (10%); 3 on unselected vote rows | 90% (28.4) | 100% (6.45 on white, 5.58 on 10%), black; 90% fails (4.43 on 10%) |
| `inverse-surface` `#2C322D` | 6 places, **dark pop-ups**: snackbars (site and profile), tooltips, the maximize hint and its arrow, the cookie banner | the text on it (`inverse-on-surface`, 10%) needs 4.5 | black (20.6) | black (18.2 with 10% text), 100% (5.58 with 10% text) |
| `inverse-primary` `#94D5A8` | 2 places: the cookie banner's button text; the snackbar's hourglass | **Frozen** | 50% (20.7) | must stay unless the Frozen table changes |

Notes for the decision:  

- `on-surface` is the main text colour.  
  A green shade would fall below the 7:1 the cards' and vote rows' text keeps; only `#000000` passes.  
- `on-surface-variant` and `on-secondary-container` can take 100% (`#2C6A46`), and then secondary text and tonal-button text would be the brand green.  
  90% falls short of 4.5:1 on the 10% and 20% fills.  
- The Frozen three need their rows in `COLOR-CONTRAST.md` changed first, as in TWEAK38.  
- In Dark, each role has its own value in `m3-tokens.css`; this tweak would change Light only unless you say otherwise.  

### ACCEPTED RECOMMENDATION

Decided by the developer 2026-11-24 12:49: the two roles whose nearest shade was 90% take 100%; the others take the nearest identified.  

- `src/public/m3-tokens.css`, Light only (Dark keeps its own values):  
  - `secondary` (focus rings) and `on-surface-variant` (secondary text, rings): 100%.  
  - `primary-container`: 40%; `on-primary-container` and `on-secondary-container`: 100%; `inverse-primary`: 50%.  
  - `on-surface` (body text) and `inverse-surface` (snackbars, tooltips, cookie banner): `#000000`.  
- `COLOR-CONTRAST.md`: the Frozen rows of `primary-container` (`#ABC3B5`), `on-primary-container` (`#2C6A46`) and `inverse-primary` (`#96B5A3`) in Light; a Change log entry.  
- `tests/color-contrast.test.ts`: the eight Light roles resolve to their new values.  
- `tasks.md` T071.  
- A scratch recomputation of the Required pairs found none failing.  
  Outside the table: the text on the "Voted" invitee chip and the card-shell badge (100% on 40%) is 3.44:1, down from 7.24:1, below the 4.5:1 small text needs.  
- Written, not run (Run Tests is empty); `npx tsc --noEmit` passes and the test parses.  

## TWEAK40 Unused Card Demo Page Rules  
[X] Resolved  
[ ] Run Tests  

From pollCard.css, where is this used:  
card-demo-page

### RECOMMENDATION

Recommended 2026-11-24 13:01.  

`body.card-demo-page` is not used by the site.  

- `src/public/pollCard.css` has two rules for it: `body.card-demo-page` (centres the body) and `body.card-demo-page .page-decor` (two faint glows, one in the old moss green `rgba(61,90,70,0.06)`).  
- No page in `src/public` has `class="card-demo-page"` on its body, and no script adds it, so neither rule ever applies.  
  The site's pages do have a `.page-decor`, but it is drawn by their own sheets, not by this rule.  
- The class comes from the original standalone demo, `requirements/pollUserInterface/poll-card.html`, which links its own copy, `poll-card.css`, in that folder.  
  The other copies are in `prototypes/` and `research/` folders, and none of their pages uses the class either.  

- **Recommendation**: remove the two rules and the header comment's sentence about them from `src/public/pollCard.css`; leave the requirements, prototypes and research copies alone.  
  - Nothing on screen changes.  
  - `tests/poll-card-assets.test.ts`: a test that `pollCard.css` no longer has `card-demo-page` rules.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 13:01.  

- `src/public/pollCard.css`: the `body.card-demo-page` and `body.card-demo-page .page-decor` rules and their comment are removed, as is the header comment's sentence about them.  
- `tests/poll-card-assets.test.ts`: "has no body.card-demo-page rules, which no page of the site uses".  
- Written, not run (Run Tests is empty); the sheet and the test parse.  
- `tasks.md` T072.  

## TWEAK41 Live Bars In Blue, No And Yes  
[X] Resolved  
[ ] Run Tests  

From pollCard.css:  
```css
  .live-bars i:nth-child(1){ background:#3B5FCC; height:60%; animation-delay:0s; }
  .live-bars i:nth-child(2){ background:#B84A1F; height:100%; animation-delay:0.18s; }
  .live-bars i:nth-child(3){ background:#1F8A6B; height:75%; animation-delay:0.36s; }
```

Set #3B5FCC to #0000FF  

Set #B84A1F to:
NEGATIVE_COLOR: BarPaletteColor = { name: "red", hex: "#EC0606" };

Set #1F8A6B to:  
AFFIRMATIVE_COLOR: BarPaletteColor = { name: "darkgreen", hex: "#006120" };

### RECOMMENDATION

Recommended 2026-11-24 13:10.  

The three bars are the animated icon in a card's Live link (`.live-link .live-bars`); the Tab Bar's Live Results icon draws its bars in the text colour (`header-tab-bar-m3.css`), so it does not change.  

- **Recommendation**: set the three colours as asked, in both schemes, in `src/public/pollCard.css`.  
  - CSS can't read `NEGATIVE_COLOR` and `AFFIRMATIVE_COLOR` (they live in `barPalette.ts` and `pollCard.js`), so the hex is written with a comment naming the constant.  
  - `tests/poll-card-assets.test.ts`: a test pins the three colours.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 13:10.  

- `src/public/pollCard.css`: `.live-bars i:nth-child(1)` `#3B5FCC` → `#0000FF`; `(2)` `#B84A1F` → `#EC0606` (`NEGATIVE_COLOR`); `(3)` `#1F8A6B` → `#006120` (`AFFIRMATIVE_COLOR`).  
- `tests/poll-card-assets.test.ts`: "are blue, the No colour and the Yes colour".  
- `tasks.md` T073.  
- Written, not run (Run Tests is empty); the test parses.  

## TWEAK42 Brand Icon And Word Mark Colours  
[-] Will not resolve  
[ ] Run Tests  

I am setting the colors in the brand icons and brand marks.  
Please remake the SVGs.  

The red color will be set to:  
NEGATIVE_COLOR: BarPaletteColor = { name: "red", hex: "#EC0606" };

The green color will be set to:  
AFFIRMATIVE_COLOR: BarPaletteColor = { name: "darkgreen", hex: "#006120" };

The speech bubble outline will be set to:  #FFFFFF  

The word Crowd, will be set to: #FFFFFF  

The word Poll, will be set to:  
NEGATIVE_COLOR: BarPaletteColor = { name: "red", hex: "#EC0606" };

The word vote and the ".", will be set to: #838B86  
This is the fill of the Tab Bar icons when disabled.  

### RECOMMENDATION

Recommended 2026-11-24 13:32.  

**Where the brand icon and word mark are.**  

- The icon (a speech bubble with a green figure in front of a red one):  
  - the site header, inline in `src/public/app.js` (`SITE_HEADER_MARKUP`, `.brand-logo`): bubble fill `#FAFAFA`, outline `#000000`, red `#E04A4A`, green `#3FB34F`;  
  - `src/public/og-logo.svg`: the same icon; `devScripts/favicon-ico.ts` renders it into `email-logo.png` (the emails' header, on the 100% green) and `og-image.png` (link previews, on white);  
  - `src/public/favicon.svg`: the two figures only, no bubble; the same script renders it into `favicon.ico`.  
- The word mark "CrowdPoll.vote™" (`.brand-wordmark`, inline in `app.js` only): "Crowd" near-black (`#020202`, `#030302`, `#030202`), "Poll" red (`#D21714`, `#CE1311`), ".vote" dark grey (`#30302F`, `#303030`, `#313030`), "™" `#000000`; the letters' holes and the ground are near-white and drawn transparent by `header-tab-bar-m3.css`.  
- In Dark, `header-tab-bar-m3.css` repaints the near-black fills and the black outline in the Dark text colour.  

**The catch.**  
The header is white in Light (`--header-paperNEW:#ffffff`), so a white "Crowd" and a white bubble outline would disappear there; they show on dark grounds: the Dark header and the emails' green header.  

Both options recolour every copy (the header's icon and word mark in `app.js`, `og-logo.svg`, `favicon.svg`) and rerun `npx tsx devScripts/favicon-ico.ts` to remake `favicon.ico`, `email-logo.png` and `og-image.png`:  

- red figure `#E04A4A` → `#EC0606` (`NEGATIVE_COLOR`); green figure `#3FB34F` → `#006120` (`AFFIRMATIVE_COLOR`);  
- bubble outline `#000000` → `#FFFFFF`; "Crowd" → `#FFFFFF`; "Poll" → `#EC0606`; ".vote" → `#838B86`;  
- "™" is not in the list and stays `#000000` (the Dark text colour in Dark).  

- **Option A** _(recommended)_: the SVGs carry the colours exactly as given, and in the Light header only, `header-tab-bar-m3.css` draws "Crowd" and the bubble outline in the Light text colour (`#000000`), as it already repaints them for Dark.  
  - Pros: the brand reads on every ground: white on the Dark header and the emails' green, black on the white Light header.  
  - Cons: the Light header shows black where the SVG says white.  
- **Option B**: the colours exactly as given, everywhere.  
  - Pros: one look on every ground.  
  - Cons: in the Light header "Crowd" and the bubble outline vanish (white on white), leaving "Poll.vote™" and an unframed icon; on the white link preview the outline vanishes too.  

Either option: the Dark rules in `header-tab-bar-m3.css` stop matching the recoloured parts (they look for the old near-black fills), so Dark shows the new colours; a test in `tests/tab-bar-assets.test.ts` (or the header's test) pins the new fills; `tasks.md` T074.  

### ACCEPTED RECOMMENDATION

Marked "will not resolve" by the developer 2026-11-24 13:34.  

- No code, test or artifact was changed; neither option was applied.  
- The brand icon and word mark keep their colours.  
- The recommendation above stays as the record of where they are and what changing them involves.  

## TWEAK43 Brand Icon And Word Mark Colours, On White  
[X] Resolved  
[ ] Run Tests  

I am setting the colors in the brand icons and brand marks.  
Please remake the SVGs.  

The red color will be set to:  
NEGATIVE_COLOR: BarPaletteColor = { name: "red", hex: "#EC0606" };

The green color will be set to:  
AFFIRMATIVE_COLOR: BarPaletteColor = { name: "darkgreen", hex: "#006120" };

The speech bubble outline will be set to:  #000000  
The fill of any SVG that has a speech bubble will be #FFFFFF.  

The word Crowd the "TM", will be set to: #000000  

The word Poll, will be set to:  
NEGATIVE_COLOR: BarPaletteColor = { name: "red", hex: "#EC0606" };

The word vote  and the ".", will be set to: #838B86  
This is the fill of the Tab Bar icons when disabled.  

The fill of the brand mark words will be transparent. 

### RECOMMENDATION

Recommended 2026-11-24 13:39.  

The icon and word mark are where TWEAK42 found them: inline in `src/public/app.js` (the header), `src/public/og-logo.svg` and `src/public/favicon.svg`, with `favicon.ico`, `email-logo.png` and `og-image.png` rendered from the two files by `devScripts/favicon-ico.ts`.  

- **Recommendation**: recolour every copy as given and rerun the script.  
  - Icon: red figure `#E04A4A` → `#EC0606`, green figure `#3FB34F` → `#006120`, bubble fill `#FAFAFA` → `#FFFFFF`, outline stays `#000000`.  
  - Word mark: "Crowd" and "™" `#000000`, "Poll" `#EC0606`, ".vote" `#838B86`; its ground and the letters' holes `fill="none"` (the sheet made them transparent before).  
  - `header-tab-bar-m3.css`: the wordmark's transparent-ground rule goes (nothing left to match); in Dark, black fills and the outline still take the Dark text colour, and the bubble's white fill stays transparent, as its near-white fill was.  
  - Tests in `tests/client-header-fit.test.ts`, `tests/pages.test.ts` and `tests/tab-bar-assets.test.ts`; `tasks.md` T074.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 13:39.  

- `src/public/app.js`: the header icon and word mark recoloured as above.  
- `src/public/og-logo.svg`, `src/public/favicon.svg`: the same icon colours (the favicon has no bubble).  
- `npx tsx devScripts/favicon-ico.ts` rewrote `favicon.ico` (16, 32, 48 px), `email-logo.png` (168 px) and `og-image.png` (1200 × 630); checked by eye.  
- `src/public/header-tab-bar-m3.css`: section 8 is the two Dark ink rules and the Dark rule that keeps the bubble transparent.  
- Tests: the header icon's fills (`client-header-fit`), `og-logo.svg`'s fills (`pages`), the word mark's four inks and no ground (`tab-bar-assets`).  
- `tasks.md` T074.  
- Written, not run (Run Tests is empty); the script and the tests parse.  

## TWEAK44 Darker Grey For .vote  
[X] Resolved  
[ ] Run Tests  

I need to make a tweak to the brand mark, "CrowdPoll.vote"  

The word vote  and the ".", will be set to: #505450

### RECOMMENDATION

Recommended 2026-11-24 13:47.  

".vote" is drawn by five paths of the header's word mark in `src/public/app.js` (`fill="#838B86"`, set in TWEAK43); the word mark is in no other file, so no image needs remaking.  

- **Recommendation**: change the five fills to `#505450`, and the expected inks in `tests/tab-bar-assets.test.ts`.  
  In Dark it stays `#505450` too: only the black parts take the Dark text colour.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 13:47.  

- `src/public/app.js`: the five ".vote" fills `#838B86` → `#505450`.  
- `tests/tab-bar-assets.test.ts`: the word mark's inks are `#000000`, `#505450`, `#EC0606` and none.  
- `tasks.md` T075.  
- Written, not run (Run Tests is empty); the script and the test parse.  

## TWEAK45 Notes Read More On The Last Line  
[X] Resolved  
[ ] Run Tests  

On the Home Page Poll Cards,   
when the Notes have more text than fit,  
change the "Read more..." text to  
"read more..."  (not capitalized)  

and move the button up as shown in the mockup below:  
![alt text](image-12.png)  

Also, on mouseover, the fill will be set to  
CROWDPOLL_GREEN_100_PERCENT 

### RECOMMENDATION

Recommended 2026-11-24 14:03.  

The button is `.poll-notes-more` (`src/public/pollCard.js`, styled in `src/public/pollCard-m3.css`); it sat on its own row under the notes (`margin:-4px 0 0 auto`).  
The notes already cut their last line to half its width when they overflow (`is-clipped`, the `.poll-notes-cut` float), leaving the right half empty: the mockup puts the button there.  

- **Recommendation**:  
  - the text "read more...";  
  - the notes box `position:relative` with `4px` bottom padding, and the button `position:absolute; right:8px; bottom:4px`, on the cut half of the last line;  
  - `decideNotesMore` cuts the last line whenever the button shows (also when the notes fit but the poll has more, `hasMoreNotes`), so the button never covers text;  
  - the phone layout (one line, the button beside it) is unchanged: `phone-card-m3.css` resets the offsets;  
  - on hover, fill `var(--crowdpoll-green-100-percent)` with white text (6.45:1), in both schemes;  
  - tests in `tests/client-poll-notes.test.ts`; `COLOR-CONTRAST.md` Change log; `tasks.md` T076.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 14:03.  

- `src/public/pollCard.js`: the button reads "read more..."; `decideNotesMore` sets `is-clipped` whenever the button shows.  
- `src/public/pollCard-m3.css`: the notes box is the button's positioning box; the button sits at the bottom right, on the cut half of the last line; hover fill `var(--crowdpoll-green-100-percent)`, text `#FFFFFF`.  
- `src/public/phone-card-m3.css`: the phone's button keeps its place beside the line (`right:auto; bottom:auto`).  
- Checked by eye in Edge against the mockup (clipped notes, and short notes with more).  
- `tests/client-poll-notes.test.ts`: the text, the hover rule, the cut when the poll has more, the button's place on wide cards and phones.  
- `COLOR-CONTRAST.md` Change log; `tasks.md` T076.  
- Written, not run (Run Tests is empty); the script and the test parse.  

## TWEAK46 Read More At The Notes' Size  
[X] Resolved  
[ ] Run Tests  

My mistake. The mockup wasn't accurate enough.  
Make the font-size in the "read more..." button, match the font-size of the notes. 

### RECOMMENDATION

Recommended 2026-11-24 14:05.  

The notes are set in `--md-sys-typescale-body-medium-size` (14px; 18px on a phone); the button used `--md-sys-typescale-label-medium-size` (12px; 15px on a phone), in `src/public/pollCard-m3.css` and again in `src/public/phone-card-m3.css`.  

- **Recommendation**: the button's `font-size` becomes `var(--md-sys-typescale-body-medium-size)` in both sheets.  
  Its weight, letter spacing, colours and place are unchanged; the 24px pill still holds the 14px line, and the phone's 48px one the 18px line.  
  A test in `tests/client-poll-notes.test.ts`; `tasks.md` T077.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 14:05.  

- `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`: the button's `font-size` is `var(--md-sys-typescale-body-medium-size)`.  
- Checked by eye in Edge: the button's text is the notes' size and still fits the cut half of the last line.  
- `tests/client-poll-notes.test.ts`: the notes and the button share the size, on wide cards and phones.  
- `tasks.md` T077.  
- Written, not run (Run Tests is empty); the test parses.  

## TWEAK47 Notes Hover Lights Read More  
[X] Resolved  
[ ] Run Tests  

Looks great.  
Now, I want it to be very clear to the user that there are more notes,  
and I want the user to click to read the notes,  
so when the user mouseovers anywhere in the notes field on the Poll Card,  
the "read more..." button will highlight, indicating it is clickable.

### RECOMMENDATION

Recommended 2026-11-24 14:09.  

A click anywhere in a card's notes already opens them (`src/public/pollCard.js`, the notes box's click handler), and the box already shows the pointer cursor; only the button itself lit up on hover (`.card-face .poll-notes-more:hover`).  

- **Recommendation**: light the button whenever the pointer is over the notes box: the rule becomes `.card-face .poll-notes:hover .poll-notes-more` (the button is inside the box, so hovering it still lights it), same fill (`var(--crowdpoll-green-100-percent)`) and white text.  
  A test in `tests/client-poll-notes.test.ts`; `COLOR-CONTRAST.md` Change log; `tasks.md` T078.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 14:09.  

- `src/public/pollCard-m3.css`: `.card-face .poll-notes:hover .poll-notes-more` replaces `.card-face .poll-notes-more:hover`.  
- `tests/client-poll-notes.test.ts`: the new rule, and no button-only hover rule.  
- `COLOR-CONTRAST.md` Change log; `tasks.md` T078.  
- Written, not run (Run Tests is empty); the test parses.  

## TWEAK48 Notes 2px Taller, Read More 2px Lower  
[X] Resolved  
[ ] Run Tests  
 Make the notes field 2px taller,  
 and move the "read more..." button down 2px.

### RECOMMENDATION

Recommended 2026-11-24 14:11.  

On a wide card the notes box is padded `4px 0 4px 14px` and "read more..." sits `bottom:4px` inside it (`src/public/pollCard-m3.css`); the phone's notes have their own padding and keep the button beside the line, so they are untouched.  

- **Recommendation**: bottom padding `4px` → `6px` (the box 2px taller, the text where it was), and the button `bottom:4px` → `2px` (2px lower).  
  A test in `tests/client-poll-notes.test.ts`; `tasks.md` T079.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 14:11.  

- `src/public/pollCard-m3.css`: `.card-face .poll-notes` padding `4px 0 6px 14px`; `.card-face .poll-notes-more` `bottom:2px`.  
- `tests/client-poll-notes.test.ts`: both values.  
- `tasks.md` T079.  
- Written, not run (Run Tests is empty); the test parses.  

## TWEAK49 What Shares The Cast Your Vote Row  
[-] Resolved (manually)  
[ ] Run Tests  

Question: are there any other UI elements that will appear on the same row as the "Cast Your Vote" button  
on the Home Page Poll Card?

![alt text](image-14.png)

### RECOMMENDATION

Recommended 2026-11-24 14:16.  

**Answer.**  
Yes.  
The row is the card front's `.actions` (`src/public/pollCard.js`, the card markup); besides the vote button it holds a link and four messages, each shown only in some cases:  

- **The vote button** (`.btn-vote`): "Cast Your Vote", or one of its other labels ("Submit vote(s)", "Remove vote"); hidden when the poll is closed, being edited, not open for voting (Initialized, Awaiting Approval, Rejected, Archived), or the viewer may not vote.  
- **Live Results** (`.live-link`, three small bars and "Live Results"): on the Trending, Newest, Search and personal tabs, beside the button, **only when Live Results is turned on** (`ENV_LIVE_RESULTS=1`, served as `liveResultsEnabled` by `/api/config`).  
  It is off where the screenshot was taken, which is why the space is empty.  
  On the Live Results tab it becomes an X, "Remove from Live Results"; it is hidden when the poll is closed, being edited or not open for voting.  
- **"Poll closed on <date>"** (`.poll-closed-message`): a closed poll, in place of the button.  
- **"This poll is momentarily unavailable to cast a vote. Please try again shortly."** (`.poll-editing-message`): while the creator edits the poll; it outranks everything else in the row.  
- **The poll's state** (`.poll-state-message`): on Your Polls only, "Initialized", "Awaiting Approval", "Rejected — <reason>" or "Archived".  
- **Why the viewer may not vote** (`.poll-blocked-message`): "You do not have permission to vote.", or the reason the server gives (banned, not invited), in place of the button.  

The vote count, "You voted" and the vote notice are on the next line (`.card-foot-row`), not this row.  

- **Recommendation**: no change; this tweak is a question.  
  Mark it resolved ("I resolved it"), or add what the row should do to the requirement and say "Next".  

### ACCEPTED RECOMMENDATION

Resolved manually by the developer 2026-11-24 14:21.  

- The question was answered above; no code, test or artifact needed changing for it.  

## TWEAK50 Centre The Card In The Back Arrow Icon  
[X] Resolved  
[ ] Run Tests  

Regarding the top-back-btn  
Move the main element to the right so that the iconized poll card rectangle is centered,  
rather than the rectangle with the arrow centered.

![alt text](image-15.png)  

There is also an icon for flipping the card the other direction.  
Rebuild that so that the iconized poll card rectangle remains centered moving the main element to the left.  

### RECOMMENDATION

Recommended 2026-11-24 14:28.  

**The back icon.**  
The icon (a card with three text lines and a curved arrow pointing left) is one inline SVG, `viewBox="-143 -218 1193 1193"`, in three places:  

- `src/public/pollCard.js`: the long ballot's top row (`.top-back-btn`) and the bottom action row (`.back-btn`);  
- `src/public/index.html`: the phone's vote bar (`.vote-bar-back`).  

The viewBox centres the card and arrow together (x 12 to about 934, centre about 453); the card alone spans x 12 to 712, centre 362, so it sits about 91 units (7.6% of the button) left of centre.  
Moving the drawing right by that much is a change to the viewBox's x origin only, `-143` → `-234.5`; the arrow's tail still fits inside the button.  
Checked by eye in Edge (rendered at 96px in a 120px circle).  
Vertically the card stays where it is, 109 units (9%) above centre, as the requirement asks only for the move to the right.  

**"An icon for flipping the card the other direction."**  
None exists in the code: the front face flips to the ballot with the text button "Cast Your Vote", and every back icon (the three above) points left.  
A mirror image (card centred, arrow curving right, the drawing moved left) is easy to make: the same SVG inside `<g transform="matrix(-1 0 0 1 724 0)">` with the new viewBox; it was rendered beside the others for this recommendation.  

- **Option A** _(recommended)_: re-centre the three back icons, and save the other-direction icon as `src/public/flip-to-ballot.svg` (not yet used by any page), for a later tweak to place.  
  - Pros: both icons are built now as asked, and nothing changes on a page that was not asked for.  
  - Cons: an unused file in `src/public/` until a tweak uses it.  
- **Option B**: re-centre the three back icons, and put the other-direction icon in the "Cast Your Vote" button, before its label.  
  - Pros: the two directions read as a pair on the card.  
  - Cons: changes the front's button, which the requirement did not ask for, and the button's width rules (`btn-vote-sizer`) would need to make room.  
- **Option C**: re-centre the three back icons only; the other-direction icon is dropped.  
  - Pros: the smallest change.  
  - Cons: the second half of the requirement is not built.  

Any option: `tests/client-back-arrow.test.ts` or a card test pins the new viewBox in all three copies; `tasks.md` T080.  

### ACCEPTED RECOMMENDATION

Option A chosen by the developer ("tweak a") 2026-11-24 14:30.  

- `src/public/pollCard.js` (`.top-back-btn`, `.back-btn`) and `src/public/index.html` (`.vote-bar-back`): the icon's viewBox `-143 -218 1193 1193` → `-234.5 -218 1193 1193`, so the page is centred across the button; nothing else in the icon changed.  
- `src/public/flip-to-ballot.svg` (new): the mirror image, the arrow curving right, with the same viewBox, for a later tweak to place.  
  - It is black (`fill="#000000"`), with the gaps where the arrow crosses the page painted `#FFFFFF`, so it reads on a white page; a page that uses it inline can recolour both, as the back icons do.  
- `tests/phone-sheets.test.ts`: the new viewBox in all three copies, none of the old one, and the new file's mirror transform.  
- `tasks.md` T080.  
- Written, not run (Run Tests is empty); the script and the test parse.  

## TWEAK51 Long Ballot Top Row Without Divider  
[X] Resolved  
[ ] Run Tests  

On the Maximized Poll Card:   

![alt text](image-16.png)

### RECOMMENDATION

Recommended 2026-11-24 14:38.  

The screenshot is a maximized ballot of 10 or more choices, whose back face repeats its action row under the title (`.actions--top`, shown by `syncTopRow` in `src/public/pollCard.js`); a 1px divider (`hr.top-divider`, `8px` margins) sits between the title's 2px rule and that row.  
Measured in Edge with the card's sheets: the Cast button is 33px under the title's rule and 4px over the first bar; without the divider, 16px and 4px.  

- **Recommendation**:  
  - remove the divider: its markup, `syncTopRow`'s line for it and its two rules;  
  - give the top row a `12px` bottom margin, matching the title section's `12px` bottom margin, so the button is 16px from the rule and 16px from the first bar;  
  - on a multiple-choice ballot, the "You may select more than one choice." line follows that margin, as before;  
  - tests in `tests/client-maximized.test.ts`; the VOTING-CENTER-UI contract (V16), spec (FR-018) and `CLAUDE_COMPLETE.md`; `tasks.md` T081.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 14:38.  

- `src/public/pollCard.js`: no `hr.top-divider`; `syncTopRow` shows the top row alone.  
- `src/public/pollCard-m3.css`: the divider's rules removed; `.card-face .actions--top{ margin:0 0 12px; }`.  
- `tests/client-maximized.test.ts`: the top row follows the title directly, no `hr`, and the centring margins.  
- `specs/20261122-012539-VOTING-CENTER-UI/contracts/ui.md` V16, `spec.md` FR-018, `CLAUDE_COMPLETE.md`: no divider.  
- `tasks.md` T081.  
- Written, not run (Run Tests is empty); the script and the test parse.  

## TWEAK52 Phone Vote Bar Back Icon Still Off Centre  
[-] Resolved in next TWEAK  
[ ] Run Tests  

On a viewports 640px, the top-back-btn  
still isn't centered.  

![alt text](image-17.png)  

On wider viewports it is good.

### RECOMMENDATION

Recommended 2026-11-24 14:43.  

At 640px and below the back button in the screenshot is the phone's vote bar (`.vote-bar-back`), which lives in `src/public/index.html`, not in the card (`src/public/pollCard.js`).  
TWEAK50 already changed its viewBox to `-234.5 -218 1193 1193`, the same as the card's two copies; `tests/phone-sheets.test.ts` checks all three.  

**Why it still looks off.**  
The server reads each HTML page once and keeps it in memory (`src/routes/assets.ts`, `render`'s `pages` map), while scripts such as `pollCard.js` are read from disk on every request.  
A server started before TWEAK50 therefore serves the new card icons (wide viewports, good) and the old `index.html` vote bar (`-143`, off centre).  
`dist/public/index.html`, the built copy from 2026-11-20, also still has the old viewBox; a server run from `dist/` would show it until `npm run build`.  

- **Recommendation**: no code change; restart the development server (and rebuild with `npm run build` if it runs from `dist/`), then reload at 640px.  
  If the icon is still off centre after the restart, say "Next" again with that result.  

![alt text](image-18.png)  

### ACCEPTED RECOMMENDATION

Marked resolved by the developer 2026-11-24 14:48: resolved in the next TWEAK.  

- No code, test or artifact was changed for this tweak.  
- The explanation above (the server keeps HTML pages in memory; `dist/public/index.html` is an old build) stays as the record for the next tweak.  

## TWEAK53 Phone Back Icons: Stale Server, Small Card Glyph  
[X] Resolved  
[ ] Run Tests  

I restarted the server.  
I opened an incognito browser window, and did a hard refresh.  

The icon isn't centered.  
But it is centered at wider viewports.  

I also noticed that the icon on the poll card itself, has a very tiny main element.  

![alt text](image-19.png)

### RECOMMENDATION

Recommended 2026-11-24 14:52.  

**The vote bar's icon (also TWEAK52).**  
The server answering on port 8080 is process 69972, `tsx src/server.ts` in this worktree, started 2026-11-24 13:17, before TWEAK50 changed `src/public/index.html` (14:30).  
It serves `pollCard.js` from disk (2 centred icons) but `index.html` from memory, and `curl http://localhost:8080/` still returns the vote bar's old `viewBox="-143 -218 1193 1193"`; the restart did not reach this process.  
The icon in `src/public/index.html` renders centred (checked in Edge at 4x, 48px in a 48px circle).  

**The card's icon on a phone.**  
`src/public/phone-card-m3.css` sizes every card icon button's glyph at 28px inside a 48px button, the flip-back button included; on wider cards it fills its 40px button, and in the vote bar its 48px button.  

- **Recommendation**:  
  - stop process 69972 (or its parent, 16796) and start the server again, then reload at 640px: the vote bar's icon is then the centred one; no code change for it;  
  - on a phone, the card's flip-back glyph fills its 48px button: `.card-face .back-btn svg` 48px in `src/public/phone-card-m3.css`;  
  - a test in `tests/phone-sheets.test.ts`; `tasks.md` T082.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 14:52.  

- `src/public/phone-card-m3.css`: `.card-face .back-btn svg` (and its not-maximized form) `width:48px; height:48px` on a phone.  
- `tests/phone-sheets.test.ts`: that rule.  
- `tasks.md` T082.  
- The running server was not stopped by this tweak; the developer restarts it.  
- Written, not run (Run Tests is empty); the test parses.  

## TWEAK54 No Gap Above Cast Your Vote On A Phone  
[X] Resolved  
[ ] Run Tests  

![alt text](image-20.png)

### RECOMMENDATION

Recommended 2026-11-24 15:09.  

A card's two faces share one grid cell (`.card-flip`, `src/public/pollCard.css`), so the card is as tall as its taller face, and the front's action row is pushed to the bottom (`margin-top:auto`).  
On a phone the ballot's rows are 52px and the results' bars 26px, so the back is usually the taller face and the front shows the difference as empty space above "Cast Your Vote".  
Measured in headless Edge at 380 × 640 against the running server: 70px and 35px of space under the last bar on two trending cards, 4px on cards whose results are the taller face.  
The maximized card already avoids this by taking the face turned away out of the flow (`phone-card-m3.css`).  

- **Recommendation**: do the same for a phone card in the grid: `.card-flip:not(.maximized-card-flip):not(.is-flipped) .card-back` and `.card-flip:not(.maximized-card-flip).is-flipped .card-front` become `position:absolute; inset:0 0 auto 0; height:auto`.  
  The card then changes height as it flips, as the maximized card does.  
  Wider cards keep their fixed height (450px) and are unchanged.  
  A test in `tests/phone-sheets.test.ts`; `tasks.md` T083.  

### ACCEPTED RECOMMENDATION

Accepted automatically (the only recommendation) 2026-11-24 15:09.  

- `src/public/phone-card-m3.css`: the rule above, after the maximized card's.  
- Measured again in headless Edge: the space under the last bar is now 12px, the bars' own bottom margin, on all four cards measured; flipped, the card takes the ballot's height.  
- `tests/phone-sheets.test.ts`: the rule.  
- `tasks.md` T083.  
- Written, not run (Run Tests is empty); the test parses.  

## TWEAK55 Is --choice-selected Used  
[X] Resolved  
[ ] Run Tests  
I this CSS variable used:  
--choice-selected

### RECOMMENDATION

**Answer: it is defined and referenced, but no one sees it today.**  
- `src/public/m3-tokens.css` sets it: Light `#643F00`, Dark `var(--md-sys-color-tertiary)` (`#FFB956`).  
- `src/public/pollCard-m3.css` reads it only as a fallback: `--vote-selected-fill:var(--bar-fill, var(--choice-selected))` (and the Dark twin with `--bar-fill-dark`).  
  A selected ballot row is drawn in its choice's bar colour from the front face;  
  the amber is used only for a row with no bar colour.  
- Every ballot row gets a bar colour.  
  `renderBallot` passes `resultColors()`, and `assignResultColors` gives every choice a hex (a manual colour, a semantic colour or the next palette colour), from the same `data` the ballot is built from.  
  So the fallback is never reached.  
- `src/public/pollCard.css` still has the old `.vote-row.is-selected{ background:var(--choice-selected); }` (Light `#E4D3AE`), but the M3 rule above overrides it on every card face.  
- It still counts in the docs and tests: `COLOR-CONTRAST.md` Required pairs (`--choice-selected` on `--choice-unselected` ≥ 3, `--on-choice-selected` on `--choice-selected` ≥ 7), checked by `tests/color-contrast.test.ts`;  
  and the feature's `data-model.md`, `research.md` R4 and `contracts/colors.md` C6.  

**Options:**  

- **A** _(recommended)_: keep it as the fallback; change nothing.  
  - Pros: a row that ever lacks a bar colour (a future caller of `renderVotingOptions` without colours) still gets a readable, checked selected state.  
  - Cons: a token and two Required pairs that describe a colour nobody sees.  
- **B**: remove it.  
  - Drop `--choice-selected` and `--on-choice-selected` from `m3-tokens.css` and `pollCard.css`, and the fallbacks in `pollCard-m3.css` (the bar colours become required);  
  - drop the two Required pairs from `COLOR-CONTRAST.md`;  
  - update `data-model.md`, `contracts/colors.md` C6, the comment in `pollCard.js` and `tests/client-wide-card.test.ts`.  
  - Pros: no dead token.  
  - Cons: a row without a bar colour would show no selected fill at all;  
    more edits for no visible change.  
- **C**: keep the token but note in `COLOR-CONTRAST.md` and `contracts/colors.md` C6 that it is only the fallback for a row without a bar colour, and delete the overridden legacy rule in `pollCard.css`.  
  - Pros: the docs say what the screen does.  
  - Cons: small doc churn.  

### ACCEPTED RECOMMENDATION

Option **B** accepted ("tweak b"), 2026-11-24 16:51: the unseen amber selected-row colours are removed.  

- `src/public/m3-tokens.css`: `--choice-selected` and `--on-choice-selected` removed from the Light and Dark alias blocks.  
- `src/public/pollCard.css`: the legacy `--choice-selected` and its overridden `.vote-row.is-selected` rule removed.  
- `src/public/pollCard-m3.css`: the selected row reads `--bar-fill` / `--bar-ink-on-fill` (and the Dark twins) with no fallback;  
  its comment says every row is given its bar colours.  
- `src/public/pollCard.js`: the vote-mode comment names the bar colour.  
- `tests/client-wide-card.test.ts`: expects the fallback-free rule and no `--choice-selected` / `--on-choice-selected` in the three sheets.  
- `COLOR-CONTRAST.md`: the two Required pairs removed (so `tests/color-contrast.test.ts` no longer checks them);  
  Change log entry "the amber selected-row colours removed".  
- `contracts/colors.md` C3 and C6, `data-model.md` (alias table and row states), `ARCHITECTURE.md` and `CLAUDE_COMPLETE.md` now describe the bar colours.  
- `tasks.md`: T084.  
- Nothing on screen changes: every ballot row already had its bar colours.  
  Tests written, not run (Run Tests is empty).  

## TWEAK56 Ballot Hint, Foot And Unselected Rows  
[X] Resolved  
[ ] Run Tests  

Refer to the mockup image below.  
![alt text](image-21.png)

On the Voting Face,  
move the "You may select more than one choice." text to the position aligned left  
with the left edge of the "Cast this vote" button.  
Also, make the text italicized.  

Set the color of the text in the red box to crowdpoll-green-100-percent.  
And italicize it.  

Set the color of unselected bars to crowdpoll-green-5-percent




### RECOMMENDATION

One resolution, in three parts, all on the voting face (`src/public/pollCard-m3.css`, `src/public/m3-tokens.css`):  

- "You may select more than one choice." (`.multi-help`, above the list and under the bottom button) moves to the left, under the left edge of "Cast this vote", in italics.  
- The foot in the red box (`.card-back .card-foot`: the count, "Votes are anonymous.", "Multiple-choice poll · You may change your vote") is italic;  
  in Light it is `--crowdpoll-green-100-percent` (`#2C6A46`, 6.45:1 on the white card).  
  Dark keeps its greys, since that green is about 2.5:1 on the dark card.  
- In Light an unselected bar (`--choice-unselected`) is `--crowdpoll-green-5-percent` (`#F4F8F6`, was `#EAEFE8`);  
  Dark is unchanged.  
  The row's label and radio ring keep their Required pairs.  

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 17:10.  

- `src/public/pollCard-m3.css`: `.card-face .multi-help` takes `text-align:start` and `font-style:italic`;  
  new rules make the back face's foot italic and, in Light, the 100% green.  
- `src/public/m3-tokens.css`: Light `--choice-unselected:var(--crowdpoll-green-5-percent)`.  
- `tests/poll-card-assets.test.ts`: new test "sets the ballot's hint at the left in italics, and its foot in italic 100% green in Light".  
- `COLOR-CONTRAST.md`: Change log entry "the ballot's unselected rows and foot";  
  `data-model.md` alias table;  
  `tasks.md` T085.  
- Tests written, not run (Run Tests is empty).  

## TWEAK57 Cast These Votes Keeps Its Size  
[X] Resolved  
[ ] Run Tests  

On the Voting Face for non-phone viewports,  
the text on the button changes to "Cast These Votes",  
the font-size shrinks too small.

### RECOMMENDATION

**Cause:** the ballot's Cast button is as wide as its hidden sizer labels, which still carry the old "Submit votes" / "Submit vote" (VOTING-CENTER-UI R11).
"Cast these votes" is a third longer, so `fitLabel` shrinks it in 0.5px steps, down to the 9px floor.

**Resolution:** give the ballot's buttons sizers carrying their own labels.

- `src/public/pollCard.js`: a new `BALLOT_WIDTH_LABELS` ("Cast this vote", or "Cast these votes" on a multiple-choice poll, plus "Remove vote" on a Dynamic-Vote poll) for `.submit-vote-btn`;
  `syncTopRow` already copies its sizers to `.top-submit-btn`.
- The front's "Cast Your Vote" keeps the old sizers and width.
- The ballot's buttons grow by up to a third, at every width (the phone uses the same buttons);
  the flip-back icon stays at the right edge.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 17:20.

- `src/public/pollCard.js`: `BALLOT_WIDTH_LABELS`;
  `setText` writes the front's sizers from `WIDTH_SETTING_LABELS` and the ballot's from `BALLOT_WIDTH_LABELS`.
- Tests: `tests/client-home.test.ts` (the ballot's sizers are "Cast these votes" / "Cast this vote"), `tests/client-remove-vote.test.ts`, `tests/poll-card-assets.test.ts`.
- Docs: VOTING-CENTER-UI `research.md` R11 (revised) and `contracts/ui.md` V5;
  `CLAUDE.md` and `CLAUDE_COMPLETE.md` (the sizer rule);
  `tasks.md` T086.
- Tests written, not run (Run Tests is empty).

## TWEAK58 Card Front Foot In Green
[X] Resolved
[ ] Run Tests

![alt text](image-22.png)

### RECOMMENDATION

The mockup's red box is the card front's foot (`.card-front .card-foot`): the vote count ("20240 votes") and the line under it ("Your poll"), and in other states "You voted" and the vote notice.

- In Light, set all of them to `--crowdpoll-green-100-percent` (`#2C6A46`, 6.45:1 on the white card), in the same rule as the ballot's foot (TWEAK56), so both faces match.
- Dark keeps its greys, since that green is about 2.5:1 on the dark card.
- The front's count stays upright (only the ballot's count was asked to be italic).

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 17:37.

- `src/public/pollCard-m3.css`: the Light green rule now covers `.card-face .card-foot` `.poll-totals`, `.poll-voted`, `.poll-vote-notice`, `.poll-listed-because`, `.poll-anonymous` and `.poll-ballot-rules`.
- `tests/poll-card-assets.test.ts`: the TWEAK56 test checks the wider rule.
- `COLOR-CONTRAST.md`: Change log entry "the card front's foot in green";
  `tasks.md` T087.
- Tests written, not run (Run Tests is empty).

## TWEAK59 Which Font Are WIRED Headlines
[-] Resolved (accepted as-is)
[ ] Run Tests

Are you able to determine which font (or similar font) that is being used for headlines on:  
wired.com?

Here is a screenshot of the headline:  
![wired.com headline](image-23.png)

### RECOMMENDATION

**Answer: yes.**
wired.com's own stylesheet (read from its home page) sets headlines in **WIRED Display**, Bold Condensed (`WiredDisplay-BoldCondensed.woff2`, weight 700, `font-stretch:75%`).
It is a custom typeface made for WIRED, not sold or licensed, so CrowdPoll cannot use it.
The page's other fonts: Breve Text (the serif standfirst), WIRED Mono (the "GROUP THERAPY" kicker and the byline), Apercu and Lab Grotesque (sans text).

**Freely licensed look-alikes** (SIL Open Font License, so a `woff2` can be committed under `src/public/fonts/`, as the no-third-party-request rule requires):

- **Barlow Condensed**, Bold or SemiBold: the closest match, a condensed grotesque with the same squared curves and tight spacing.
- **Roboto Condensed** Bold (or Roboto's variable `wdth` axis): the same family the site already uses for its text, so it looks the most at home.
- **Oswald** SemiBold: narrower and taller, more poster-like.
- **Archivo** (variable, `wdth` 62–125) Bold Condensed: close, with a wider weight range.

**Options:**

- **A** _(recommended)_: no change to CrowdPoll; this tweak was a question, and the answer above is the resolution.
- **B**: set the poll card titles (`.question`) in Barlow Condensed Bold:
  commit `barlow-condensed-latin.woff2` (+ `-latin-ext`) and `OFL-barlow-condensed.txt` under `src/public/fonts/`, add its `@font-face` to `fonts.css`, add an M3 token (e.g. `--crowdpoll-headline-font`) in `m3-tokens.css` and use it for `.question`.
  Titles would get narrower, so the card fitting would need a check in Edge.
- **C**: the same as B with Roboto Condensed (the width axis of the Roboto the site already ships), to stay in one family.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-24 19:08.
The answer above resolves the question;
no code, test or artifact changed.

## TWEAK60 Poll Card Titles In Oswald
[X] Resolved
[ ] Run Tests

I am going to try  
font-family: 'Oswald', sans-serif;
font-weight: 500;
letter-spacing: -0.050em;  

Please use that for rendering the title on the home page Poll Cards,  
and the Miximized View Poll Cards.

### RECOMMENDATION

Set the poll card title (`.card-face .question`, the same element in the home page grid and the maximized view) in Oswald, weight 500, letter-spacing -0.050em.

- Pages may not load a font from another origin (`tests/no-third-party.test.ts`), so Oswald is committed like Roboto, Inter and Fraunces:
  the variable Oswald (weights 200–700, SIL Open Font License) from `@fontsource-variable/oswald` 5.2.8, latin and latin-ext subsets, as `src/public/fonts/oswald-latin.woff2` and `oswald-latin-ext.woff2`, its licence as `OFL-oswald.txt`, and two `@font-face` rules in `fonts.css` with the same unicode ranges as the other fonts.
- The three values become tokens in `m3-tokens.css` (`--crowdpoll-card-title-font`, `-weight`, `-tracking`), since M3 layers hold only tokens.
- `pollCard-m3.css` applies them to `.card-viewport:not(.card-shell-viewport) .card-face .question`;
  the sign-in and other shell cards keep Title Large.
- Size and line height are unchanged (18–20px, 25px on a phone).

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 19:20.

- `src/public/fonts/`: `oswald-latin.woff2`, `oswald-latin-ext.woff2`, `OFL-oswald.txt`;
  `fonts.css` gains the two `@font-face` rules.
- `src/public/m3-tokens.css`: the three card-title tokens.
- `src/public/pollCard-m3.css`: the card-title rule.
- `tests/m3-assets.test.ts`: new test "sets a poll card's title in Oswald 500 at -0.05em, from the committed font".
- `tasks.md` T088.
- Checked in Edge at 1280 × 900 against the running server: the title computes to `Oswald, sans-serif`, 500, `-1px` at 20px, and the font loads.
- Tests written, not run (Run Tests is empty).

## TWEAK61 Card Title Tracking -0.040em
[X] Resolved
[ ] Run Tests

Excellent.  
Let try just a bit more spacing.  
letter-spacing: -0.040em;  

### RECOMMENDATION

Change the one token TWEAK60 added: `--crowdpoll-card-title-tracking` in `src/public/m3-tokens.css`, `-0.050em` → `-0.040em` (at 20px, -1px → -0.8px).
Grid and maximized titles both follow it.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 19:22.

- `src/public/m3-tokens.css`: `--crowdpoll-card-title-tracking:-0.040em;`.
- `tests/m3-assets.test.ts`: the TWEAK60 test expects `-0.040em`.
- `tasks.md`: T088 now says -0.040em (TWEAK61).
- Tests written, not run (Run Tests is empty).

## TWEAK62 Poll Card Subtitles In Oswald
[X] Resolved
[ ] Run Tests
I tweaked it myself in m3-tokens.css:  
--crowdpoll-card-title-font:'Oswald', sans-serif;
--crowdpoll-card-title-weight:450;
--crowdpoll-card-title-tracking:-0.040em;

Now, please render the subtitle using:  
font-family: 'Oswald', sans-serif;
font-weight: 250;
letter-spacing: -0.04em;  

### RECOMMENDATION

- Keep the developer's title weight of 450 in `m3-tokens.css`, and bring the TWEAK60 test in line with it.
- Set the subtitle (`.card-face .subtitle`, grid and maximized) in Oswald 250 at -0.04em, the same way as the title:
  three tokens in `m3-tokens.css` (`--crowdpoll-card-subtitle-font`, `-weight`, `-tracking`) and a rule on `.card-viewport:not(.card-shell-viewport) .card-face .subtitle` in `pollCard-m3.css`.
  Its size, line height and colour are unchanged;
  the committed variable Oswald covers weights 200–700, so 250 needs no new file.
- Shell cards (sign-in and the like) keep Body Medium.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 19:28.

- `src/public/m3-tokens.css`: the three subtitle tokens (the title tokens are the developer's, untouched).
- `src/public/pollCard-m3.css`: the subtitle rule;
  the comment above the title rule names both.
- `tests/m3-assets.test.ts`: the test expects title weight 450 and the subtitle tokens and rule.
- `tasks.md` T089.
- Checked in Edge at 1280 × 900 against the running server: the title computes to Oswald 450, -0.8px at 20px;
  the subtitle to Oswald 250, -0.56px at 14px.
- Tests written, not run (Run Tests is empty).

## TWEAK63 A Serif Like The New York Times For Notes
[X] Resolved
[ ] Run Tests

For the text in the notes,  
can you determine a similar font to what is used for the articles at nytimes.com:  

![alt text](image-24.png)

### RECOMMENDATION

**Answer: very probably NYT Imperial, which CrowdPoll cannot use.**
nytimes.com refused an automated fetch of its home page (HTTP 403), so this could not be read from its stylesheet as WIRED's was (TWEAK59).
From the Times's published type system, the grey summary under a headline, like the article text, is set in **NYT Imperial** (`nyt-imperial`).
The headlines are NYT Cheltenham and the "5 MIN READ" labels NYT Franklin.
All three are made for the Times and are not licensed to others.

**Freely licensed look-alikes** (SIL Open Font License, so a `woff2` can be committed under `src/public/fonts/`):

- **Source Serif 4**, Regular: the closest in feel, a sturdy reading serif with a large x-height, and a variable font (weights 200–900, an optical-size axis for small text).
- **PT Serif**: a little narrower and darker, also made for screen text.
- **Charis SIL**: wide and very readable at small sizes.
- **Georgia** needs no file, but it is a system font, missing on Android and Linux, where the notes would fall back to another serif.

**Options:**

- **A**: no change to CrowdPoll; the answer above is the resolution.
- **B** _(recommended)_: set the poll notes in Source Serif 4, as Oswald was added (TWEAK60):
  commit `source-serif-4-latin.woff2` and `-latin-ext.woff2` with `OFL-source-serif-4.txt`, add its `@font-face` rules to `fonts.css`, add notes tokens (`--crowdpoll-notes-font`, `-weight`) to `m3-tokens.css`, and apply them to the card's notes preview (`.poll-notes`, grid and maximized) and the full notes.
  Size, line height, colour and the "read more..." button stay as they are;
  the clipped preview would be re-checked in Edge, since a serif's line length differs.
- **C**: the same as B with PT Serif.

### ACCEPTED RECOMMENDATION

Option **B** accepted ("tweak b"), 2026-11-24 20:00: a poll's notes are set in Source Serif 4.

- `src/public/fonts/`: `source-serif-4-latin.woff2` and `source-serif-4-latin-ext.woff2` (the variable font, weights 200–900, from `@fontsource-variable/source-serif-4` 5.2.9) and `OFL-source-serif-4.txt`;
  `fonts.css` gains their two `@font-face` rules.
- `src/public/m3-tokens.css`: `--crowdpoll-notes-font:'Source Serif 4', Georgia, serif;` and `--crowdpoll-notes-weight:400;`.
- `src/public/pollCard-m3.css`: the card's notes preview (`.card-face .poll-notes`) and the maximized view's notes (`.maximized-notes`) use the tokens;
  "read more..." keeps its own sans rule.
  Size, line height and colour are unchanged.
- `tests/m3-assets.test.ts`: new test "sets a poll's notes in Source Serif 4, from the committed font, and keeps read more in the sans".
- `tasks.md` T090.
- Checked in Edge at 1280 × 700 against the running server: the notes compute to Source Serif 4, 400, 14px, and the font loads;
  the preview is still clipped at two and a half lines (60px) with "read more..." in Roboto on the cut line.
- Tests written, not run (Run Tests is empty).

## TWEAK64 Lighter Notes, Tighter Subtitle
[X] Resolved
[ ] Run Tests

Let's try  
--crowdpoll-notes-weight:300; 

and add 
--crowdpoll-card-subtitle-tracking: -0.1em   

### RECOMMENDATION

Two token values in `src/public/m3-tokens.css`:

- `--crowdpoll-notes-weight`: `400` → `300` (Source Serif 4 is variable from 200, so no new file).
- `--crowdpoll-card-subtitle-tracking` already exists (TWEAK62, `-0.04em`), so "add" is read as setting it: `-0.04em` → `-0.1em` (-1.4px at 14px).

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 20:04.

- `src/public/m3-tokens.css`: `--crowdpoll-notes-weight:300;` and `--crowdpoll-card-subtitle-tracking:-0.1em;`.
- `tests/m3-assets.test.ts`: both tests expect the new values.
- `tasks.md` T091.
- Checked in Edge at 1280 × 420 against the running server: notes compute to Source Serif 4 300;
  the subtitle to Oswald 250 at -1.4px, where its letters touch ("PollforDemonstrationPurposes" reads as one word at a glance).
- Tests written, not run (Run Tests is empty).

## TWEAK65 Notes Tracking, Subtitle Restored
[X] Resolved
[ ] Run Tests
I made a typo in the previous tweak.  
It should be:  

--crowdpoll-notes-weight:300; 
--crowdpoll-notes-tracking: -0.01em  

Please restore crowdpoll-card-subtitle-tracking to its previous value

### RECOMMENDATION

- Keep `--crowdpoll-notes-weight:300` (TWEAK64).
- Restore `--crowdpoll-card-subtitle-tracking` to its value before TWEAK64, `-0.04em`.
- Add `--crowdpoll-notes-tracking:-0.01em` to `src/public/m3-tokens.css` and use it as the letter-spacing of the card's notes preview (`.card-face .poll-notes`, which had Body Medium's tracking) and the maximized view's notes (`.maximized-notes`, which had none).

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 20:08.

- `src/public/m3-tokens.css`: `--crowdpoll-card-subtitle-tracking:-0.04em;` and the new `--crowdpoll-notes-tracking:-0.01em;`.
- `src/public/pollCard-m3.css`: both notes rules take `letter-spacing:var(--crowdpoll-notes-tracking)`.
- `tests/m3-assets.test.ts`: the subtitle test expects `-0.04em` again;
  the notes test expects the tracking token in both rules.
- `tasks.md` T092 (T091 keeps its record of TWEAK64).
- Checked in Edge at 1280 × 900 against the running server: the subtitle computes to Oswald 250 at -0.56px (14px);
  the notes to Source Serif 4 300 at -0.14px.
- Tests written, not run (Run Tests is empty).

## TWEAK66 Smaller Notes Text
[X] Resolved
[ ] Run Tests

The font-size of the notes text can now be smaller.  
For example, if it is 18px, let's try 16px.  
If it is, 14px, let's try 13px. 

### RECOMMENDATION

The notes take their size from two type-scale tokens today:
the card's preview Body Medium (14px, 18px on a phone), the maximized notes Body Large (16px, 20px on a phone).
Lowering those tokens would shrink every Body text on the site, so the notes get their own size tokens in `src/public/m3-tokens.css`:

- `--crowdpoll-notes-size`: 13px (was 14px), on a phone 16px (was 18px) — the card's preview, as asked.
- `--crowdpoll-notes-large-size`: 15px (was 16px), on a phone 18px (was 20px) — the maximized notes, by the same steps.
- Line heights stay (so the preview's two-and-a-half-line cut keeps its 60px), and "read more..." keeps Body Medium.

The developer has tuned the notes and subtitle tokens by hand since TWEAK65 (notes weight 350, notes tracking -0.025em, subtitle tracking -0.01em);
those values are kept, and the tests now check that those tokens exist and are used rather than pinning their values.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 20:36.

- `src/public/m3-tokens.css`: `--crowdpoll-notes-size` and `--crowdpoll-notes-large-size`, with phone values in the phone type-scale block.
- `src/public/pollCard-m3.css`: `.card-face .poll-notes` and `.maximized-notes` use them.
- `tests/m3-assets.test.ts`: checks the size tokens and rules;
  the title, subtitle and notes weight and tracking tokens are checked by shape, not value.
- `tasks.md` T093.
- Checked in Edge against the running server: at 1280 × 900 the preview is 13px on a 20px line, still clipped at 60px;
  at 380 × 800, 16px on a 25px line, one line;
  "read more..." stays 14px / 18px.
- Tests written, not run (Run Tests is empty).

## TWEAK67 A Line And A Half Of Notes On A Phone
[X] Resolved
[ ] Run Tests

More tweaks for the notes.  
On the Home Page Poll Card,  
for all widths, when the current rule is to render one line of notes,  
change that to 1 and a half lines,  
with the "read more..." on the second line, right justified.

### RECOMMENDATION

Only the phone layout (≤ 640px, `src/public/phone-card-m3.css`) shows one line of notes;
wider cards already show two and a half lines with read more in the cut half of the last line.
On a phone, use that same mechanism with two lines:

- the notes box is no longer a flex row with a 64px minimum: it is a block with 6px top and bottom padding, like the wider cards;
- the text clamps at 2 lines, and the half-line cut (`pollCard-m3.css`) is no longer switched off, so overflowing notes stop halfway along the second line in an ellipsis;
- "read more..." is placed as on wider cards, 8px from the right and level with the second line (`bottom:6px`), its pill one line (25px) tall;
  its 8px halo keeps a 41px touch target.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 20:46.

- `src/public/phone-card-m3.css`: the phone notes rules above;
  the one-line rules (`line-clamp:1`, the hidden cut, the 48px in-line button and its `position:relative` override) are gone.
- `tests/client-poll-notes.test.ts`: expects the two-line clamp, the cut left on, and read more at `right:8px; bottom:6px`;
  it also now expects the notes' `--crowdpoll-notes-size` (TWEAK66).
- `tasks.md` T094.
- Checked in Edge on the phone layout against the running server: the notes box is 62px, the text two lines (50px) and clipped;
  read more is 25px tall, 8px from the right, its bottom level with the second line.
- Tests written, not run (Run Tests is empty).

## TWEAK68 A Font Like The New York Times Menus
[X] Resolved
[ ] Run Tests

Now, I'm looking to redesign the Menu and the other menus.  
Which fonts are similar to the tab menu on nytimes.com

![alt text](image-25.png)

### RECOMMENDATION

**Answer: very probably NYT Franklin, which CrowdPoll cannot use.**
nytimes.com refuses automated fetches (HTTP 403, TWEAK63), so this is from the Times's published type system, not its stylesheet.
The section bar ("U.S.", "World", "Business" …), the edition links above it ("U.S. INTERNATIONAL CANADA …", the same face in capitals with wide letter-spacing), the date and "Today's Paper" are set in **NYT Franklin** (`nyt-franklin`), the Times's own cut of Franklin Gothic, at a medium weight.
It is made for the Times and not licensed to others.

**Freely licensed look-alikes** (SIL Open Font License, so a `woff2` can be committed under `src/public/fonts/`):

- **Libre Franklin**: a revival of Franklin Gothic, and the closest match; variable, weights 100–900.
- **Public Sans**: derived from Libre Franklin, a little more neutral and even.
- **Inter**: already committed (`src/public/fonts/inter-*.woff2`), so no new file;
  a neutral grotesque, close in colour at 500 but rounder and less "newspaper".
- **Work Sans**: wider, with a similar early-grotesque feel.

**Options** (which menus change — the avatar menu, the Tab Bar's menu, the Tab Bar labels — would be settled when the redesign is written as a tweak):

- **A**: no change to CrowdPoll yet; the answer above is the resolution, and the redesign comes as its own tweak.
- **B** _(recommended)_: add Libre Franklin as Oswald and Source Serif 4 were (TWEAK60, TWEAK63): commit its latin and latin-ext `woff2` and `OFL-libre-franklin.txt`, add its `@font-face` rules to `fonts.css`, and add a menu token (`--crowdpoll-menu-font`, with `-weight` and `-tracking`) to `m3-tokens.css`, ready for the menus;
  the menus switch to it in the redesign tweak.
- **C**: the same as B with Inter, which the site already ships, so no new file.

### ACCEPTED RECOMMENDATION

Option **C** accepted ("tweak c"), 2026-11-24 21:05: the menus will use Inter, which the site already ships.

- Where Inter renders today (checked in Edge on `/`, `/privacy`, `/terms` and `/login` against the running server):
  the site footer on every page, the card's "Maximize Poll" hover hint, the whole Privacy Policy and Terms of Service, and the sign-in card's subtitle lines, hint and "Email a login link" button.
  The menus (avatar menu, the Tab Bar's menu) are Roboto (`header-tab-bar-m3.css`, `single-column-m3.css`).
- `src/public/m3-tokens.css`: `--crowdpoll-menu-font:'Inter', sans-serif;`, `--crowdpoll-menu-weight:500;`, `--crowdpoll-menu-tracking:0;`.
  No new font file: `inter-latin.woff2` and `inter-latin-ext.woff2` are already committed (weights 400–700).
  No rule reads the tokens yet, so nothing on screen changes;
  the menus switch to them in the redesign tweak.
- `tests/m3-assets.test.ts`: new test "holds the menu font tokens on Inter, a committed font".
- `tasks.md` T095.
- Tests written, not run (Run Tests is empty).

## TWEAK69 Inter In Place Of Roboto
[X] Resolved
[ ] Run Tests
Change every use of Roboto to Inter.  
Except any element on the Login page that specifically requires Roboto because of social sign-in branding.

### RECOMMENDATION

Roboto reaches the pages through one token, `--md-sys-typescale-font` in `src/public/m3-tokens.css`, which every M3 layer reads.

- Set it to `'Inter', system-ui, -apple-system, "Segoe UI", sans-serif` (Inter is committed, weights 400–700).
- The one sign-in element whose branding asks for Roboto is Google's button ("Sign in with Google" in Roboto Medium, Google's guidelines);
  it gets its own token, `--crowdpoll-google-button-font` (Roboto), on `.oauth-google` in `card-shell-m3.css`.
  Apple, Microsoft and Amazon keep the site's sans, as before.
  The Roboto files stay for that button.
- Left as they are: the fallback lists in the legacy `pollCard.css` and `tabs.css` (Inter first, Roboto only as a system fallback) and the email templates' system font stack (`src/email/templates.ts`), since mail clients cannot load the site's fonts.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 21:29.

- `src/public/m3-tokens.css`: `--md-sys-typescale-font` is Inter;
  new `--crowdpoll-google-button-font`.
- `src/public/card-shell-m3.css`: `.oauth-google` uses it.
- `README.md`: the Look line names Inter (titles Oswald, notes Source Serif 4).
- `tests/m3-assets.test.ts`: new test "sets the site's sans in Inter, keeping Roboto only for Google's sign-in button".
- `tasks.md` T096.
- Checked in Edge at 1280 × 900 against the running server: on `/` the text is Inter (576 elements), Oswald (titles) and Source Serif 4 (notes), no Roboto, no Cast or tab label overflowing;
  on `/login` only Google's button label is Roboto.
- Tests written, not run (Run Tests is empty).

## TWEAK70 Barlow Condensed In Place Of Inter
[X] Resolved
[ ] Run Tests

I manually changed:  
--md-sys-typescale-title-small-tracking:-0.02em;

I want to try the font 
barlow condensed  
instead of Inter.

### RECOMMENDATION

- Keep the developer's `--md-sys-typescale-title-small-tracking:-0.02em` (no test pins its value).
- Set the site's sans, `--md-sys-typescale-font` (Inter since TWEAK69), to Barlow Condensed.
  Barlow Condensed (SIL Open Font License) has no variable version, so the weights the M3 layers use — 400, 500, 600 and 700 — are committed as static files, latin and latin-ext, from `@fontsource/barlow-condensed` 5.2.6, with `OFL-barlow-condensed.txt` and eight `@font-face` rules in `fonts.css`.
- Google's sign-in button keeps Roboto (TWEAK69).
- Not changed, since they do not read the token: the legacy sheets' literal Inter (the footer, the card's "Maximize Poll" hint, the Privacy Policy and Terms, the sign-in card's hints and "Email a login link"), and the unused menu token (`--crowdpoll-menu-font`, TWEAK68).
  They can follow in a later tweak if the trial is kept.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 21:43.

- `src/public/fonts/`: `barlow-condensed-{latin,latin-ext}-{400,500,600,700}.woff2` and `OFL-barlow-condensed.txt`;
  `fonts.css` gains their eight `@font-face` rules.
- `src/public/m3-tokens.css`: `--md-sys-typescale-font:'Barlow Condensed', system-ui, -apple-system, "Segoe UI", sans-serif;`.
- `README.md`: the Look line names Barlow Condensed.
- `tests/m3-assets.test.ts`: the TWEAK69 test now expects Barlow Condensed and its eight files.
- `tasks.md` T097.
- Checked in Edge at 1280 × 900 against the running server: on `/` 566 text elements are Barlow Condensed, the titles Oswald, the notes Source Serif 4, and 10 (footer, hover hint) Inter;
  no Cast or tab label overflows;
  on `/login` only Google's button is Roboto.
- Tests written, not run (Run Tests is empty).

## TWEAK71 Card Subtitle In Black
[X] Resolved
[ ] Run Tests
Set the subtitle font color to black

### RECOMMENDATION

The poll card's subtitle (`.card-face .subtitle`, grid and maximized) is `--md-sys-color-on-surface-variant`, the 100% CrowdPoll green in Light.
Give the card's subtitle `--md-sys-color-on-surface`, as the title has:
black (`#000000`) in Light, 21:1 on the white card;
in Dark the light `on-surface`, since black would not show on the dark card.
The rule is the card subtitle's own (`.card-viewport:not(.card-shell-viewport) .card-face .subtitle`), so the sign-in and other shell cards keep theirs.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-24 21:47.

- `src/public/pollCard-m3.css`: the card subtitle rule takes `color:var(--md-sys-color-on-surface)`.
- `tests/m3-assets.test.ts`: the subtitle rule's check includes the colour.
- `COLOR-CONTRAST.md`: Change log entry "the card subtitle in black";
  `tasks.md` T098.
- Checked in Edge at 1280 × 900 against the running server: the subtitle computes to `rgb(0, 0, 0)` in Light and `rgb(213, 225, 218)` (the Dark `on-surface`) in Dark.
- Tests written, not run (Run Tests is empty).

## TWEAK72 Card Foot Rows In Dark
[X] Resolved
[ ] Run Tests

I tweaked the color of the card foot rows in Light as follows:  
```css
:root:not([data-theme="dark"]) .card-face .card-foot .poll-totals,
:root:not([data-theme="dark"]) .card-face .card-foot .poll-voted,
:root:not([data-theme="dark"]) .card-face .card-foot .poll-vote-notice,
:root:not([data-theme="dark"]) .card-face .card-foot .poll-listed-because,
:root:not([data-theme="dark"]) .card-face .card-foot .poll-anonymous,
:root:not([data-theme="dark"]) .card-face .card-foot .poll-ballot-rules{ 
  color:var(--md-sys-color-on-surface); 
}
```

Where is the equivalent for Dark?  



### RECOMMENDATION

There is no Dark equivalent.
Your rule (`src/public/pollCard-m3.css`, under `:root:not([data-theme="dark"])`) is Light only;
in Dark the foot rows fall back to the shared rules just above it:

- the count (`.poll-totals`) in `--md-sys-color-on-surface-variant`, the 30% CrowdPoll green;
- "You voted", the vote notice, why the poll is listed, "Votes are anonymous." and the ballot rules in `--md-sys-color-outline`, the 70% CrowdPoll green (`#6B977E`).

Whichever option you take, these are brought into line with your Light edit:

- the comment above the rule, which still says "the 100% CrowdPoll green";
- `tests/poll-card-assets.test.ts`, which still expects `--crowdpoll-green-100-percent` (it would fail as the file now stands);
- a `COLOR-CONTRAST.md` Change log entry and a `tasks.md` task.

Options:

- **a** _(recommended)_: Dark matches Light — drop the `:root:not([data-theme="dark"])` qualifier so one rule sets the six foot rows to `--md-sys-color-on-surface` in both schemes: black in Light, the 20% CrowdPoll green (`#D5E1DA`) in Dark.
  - Pros: one rule, the feet read the same way as the title and subtitle (TWEAK71) in both schemes.
  - Cons: the Dark feet lose their quieter grey-green and weigh as much as the poll's text.
- **b**: Leave Dark as it is (the 30% and 70% greens); only the comment, test and docs follow your Light edit.
  - Pros: no visual change in Dark.
  - Cons: the two schemes differ: the count and the notes are two different greens in Dark, one colour in Light.
- **c**: A Dark rule of its own, all six rows in `--md-sys-color-on-surface-variant` (the 30% green): one colour, as in Light, but a step quieter than the text.
  - Pros: one colour per scheme, the feet still set apart from the poll's text in Dark.
  - Cons: a second rule to keep in step.

### ACCEPTED RECOMMENDATION

Option a accepted by "tweak a", 2026-11-25 10:40.

- `src/public/pollCard-m3.css`: the `:root:not([data-theme="dark"])` qualifier is dropped, so one rule sets the six foot rows to `--md-sys-color-on-surface` in both schemes: black in Light, the 20% CrowdPoll green (`#D5E1DA`, 12.15:1 on the card) in Dark;
  the comment above it now says so.
- `tests/poll-card-assets.test.ts`: the foot test expects the one rule in `on-surface`, and no Light-only foot rule.
- `COLOR-CONTRAST.md`: Change log entry "the card feet in the card's text colour";
  `tasks.md` T099.
- Checked in Edge at 1280 × 900 against the running server: all six foot rows compute to `rgb(0, 0, 0)` in Light and `rgb(213, 225, 218)` in Dark.
- Tests written, not run (Run Tests is empty).

## TWEAK73 Dark Text In White
[X] Resolved
[ ] Run Tests

Set
:root[data-theme="dark"]{
  color-scheme:dark;
  --md-sys-color-on-surface:var(#FFFFFF);

### RECOMMENDATION

Set Dark `--md-sys-color-on-surface` (the `:root[data-theme="dark"]` block of `src/public/m3-tokens.css`) to `#FFFFFF`, reading the requirement's `var(#FFFFFF)` as the colour itself, since `var()` takes only a custom property name and the declaration would otherwise be dropped.
It was the 20% CrowdPoll green (`#D5E1DA`).
Everything that reads it turns white in Dark: `--ink` and `--header-text`, the card's title, subtitle, notes and feet (TWEAK71, TWEAK72), and the admin card's tints mixed from it.
White is 16.35:1 on the card (from 12.15:1) and 18.49:1 on the page, so every Required pair with it only gains contrast;
Light stays black.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 11:06.

- `src/public/m3-tokens.css`: Dark `--md-sys-color-on-surface:#FFFFFF;`.
- `tests/color-contrast.test.ts`: the role test checks the Dark value.
- `COLOR-CONTRAST.md`: Change log entry "Dark text in white";
  `tasks.md` T100.
- Checked in Edge at 1280 × 900 against the running server, in Dark: the token is `#FFFFFF`, and the card title, subtitle, foot and page text compute to `rgb(255, 255, 255)`.
- Tests written, not run (Run Tests is empty).

## TWEAK74 Purpose Of On-Surface-Variant
[-] Resolved (accepted as-is)
[ ] Run Tests

What is the main purpose of:  
--md-sys-color-on-surface-variant

### RECOMMENDATION

A question, answered here; nothing is changed.

`--md-sys-color-on-surface-variant` is Material 3's colour for **secondary content on a surface**: text, icons and outlines that should read clearly but rank below the main text (`--md-sys-color-on-surface`).
In this site it is the 100% CrowdPoll green (`#2C6A46`) in Light and the 30% CrowdPoll green (`#C0D2C8`) in Dark (`src/public/m3-tokens.css`), and it is used for:

- **secondary text**, directly and through `--muted`:
  the shared message rule on a card face (the vote count's base colour, the closed, editing, state and blocked messages);
  the shell cards' status line, sharing note, "or" divider and sign-in foot;
  the line graph's labels, total and axis text;
  the empty-tab line;
  admin list rows (`admin-card-m3.css`, its largest user);
- **the Tab Bar's other tabs**, through `--tab-text`, and the single-column "More" tab;
- **icons and quiet buttons**: the card's maximize button, the maximized card's close button, the live link while it shows its ×, the header's search clear, avatar button and avatar menu items;
- **placeholders** in the header search, the search tab and the sign-in fields;
- **rings**: a ballot row's radio and checkbox ring and the sign-in card's checkbox.

It carries three Required pairs in `COLOR-CONTRAST.md` (4.5:1 on the card and on an even admin row, 3:1 for the ring on an unselected row), plus `--muted`'s two (4.5:1 on the page and on a card).
The poll card's title, subtitle and feet no longer use it: since TWEAK71–72 they take `on-surface`, which TWEAK73 made white in Dark.

Say "accept as is" to close this tweak, or add a tweak if you want any of these to change.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 11:51.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK75 Secondary Text In On-Surface
[X] Resolved
[ ] Run Tests

I want to change some of the elements rendered with  
`--md-sys-color-on-surface-variant` 
and render them with  
`--md-sys-color-on-surface` 

- **secondary text**, directly and through `--muted`:
  the shared message rule on a card face (the vote count's base colour, the closed, editing, state and blocked messages);
  the shell cards' status line, sharing note, "or" divider and sign-in foot;
  the line graph's labels, total and axis text;
  the empty-tab line;
  admin list rows (`admin-card-m3.css`, its largest user);
- **the Tab Bar's other tabs**, through `--tab-text`, and the single-column "More" tab;

### RECOMMENDATION

Move the two listed groups from `--md-sys-color-on-surface-variant` to `--md-sys-color-on-surface` (black in Light, white in Dark), rule by rule, so icons, quiet buttons, placeholders and rings keep `on-surface-variant`:

- **secondary text**:
  - `pollCard-m3.css`: the shared message rule on a card face (the vote count's base colour; the closed, editing, state and blocked messages);
  - `card-shell-m3.css`: the status line, the sharing note, the "or" divider and the sign-in foot;
  - `line-graph-m3.css`: the subtitle, the note, the legend's percentages, the total and the axis text;
  - `empty-tab-line-m3.css`: the empty-tab line;
  - `admin-search-m3.css`: the admin list rows (`.admin-result-row`).
    A correction to TWEAK74's answer: these rows are in `admin-search-m3.css`, not `admin-card-m3.css`;
    the admin card's own secondary text (status line, field labels, wizard notes) is not in this list and keeps `on-surface-variant`.
- **the Tab Bar's other tabs**: `--tab-text` in both schemes (it also colours the single-column menu button), and the single-column "More" tab;
  the More menu's items follow, since they are the same other tabs;
  the open tab keeps `primary` and its underline.
- `--muted` stays as it is: every listed element's M3 rule overrides its legacy `--muted` colour, and changing it would also turn the legacy search icons and placeholders.
- `COLOR-CONTRAST.md`: the even admin row's Required pair becomes `on-surface` on `surface-container`;
  the other pair drops "an admin list row's text".

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 12:00.

- The fourteen rules above take `var(--md-sys-color-on-surface)` (`fill` for the axis text);
  `m3-tokens.css`: `--tab-text:var(--md-sys-color-on-surface)` in Light and Dark.
- `tests/m3-assets.test.ts`: the Tab Bar token map expects `on-surface`;
  new test "draws secondary text, the Tab Bar's other tabs and the More tab and its menu in on-surface".
- `COLOR-CONTRAST.md`: the two admin row pairs, and the Change log entry "secondary text and the other tabs in the text colour";
  `tasks.md` T101.
- Checked in Edge at 1280 × 900 against the running server: on `/` an inactive tab is `rgb(0, 0, 0)` in Light and `rgb(255, 255, 255)` in Dark, the open tab still the primary green;
  on `/login` the "or" divider and the status line are `rgb(0, 0, 0)`.
- Tests written, not run (Run Tests is empty).

## TWEAK76 Purpose Of add-own-m3.css
[-] Resolved (accepted as-is)
[ ] Run Tests

What are the css rules in the following file used for:  
src\public\add-own-m3.css

### RECOMMENDATION

A question, answered here; nothing is changed.

`src/public/add-own-m3.css` styles the **"add your own choice" row** on a poll card's ballot (VOTING-CENTER-UI), shown when the poll lets voters add choices and it is below its maximum number of choices.
`pollCard.js` (`createAddOwnRow`) builds it as the ballot's last row; it is loaded by `index.html` and pinned in `tests/m3-assets.test.ts`.
It is drawn as a Material 3 outlined text field:

- `.add-own-item`: the row itself, a 1 px `outline` border with small rounded corners on `surface-container-lowest`;
  `[hidden]` hides it when adding is not allowed;
  `:focus-within` gives it a 2 px `primary` border while typing.
- `.add-own-input`: the text box filling the row, borderless and transparent, its text in `on-surface` at body-medium size.
- `.add-own-input::placeholder`: the hint "Enter your own choice, then press Enter." (↵ on touch-only devices), in italics in `on-surface-variant`.
- `.add-own-counter`: the character counter at the right of the row (e.g. "12 / 80", shown once something is typed), body-small in `on-surface-variant`; hidden from screen readers.
- `.add-own-support`: the error line under the row (e.g. "This poll already has that choice."), body-small in `error`, announced politely to screen readers;
  `[hidden]` hides it when there is no error.

Say "accept as is" to close this tweak, or add a tweak if you want any of it to change.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 12:10.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK77 Active Tab Underline Insets
[-] Resolved (accepted as-is)
[ ] Run Tests

What do left and right do in:  
.tab-bar .tab.is-active::after{
  content:'';
  position:absolute;
  left:16px;
  right:16px;
  bottom:0;
  height:5px;
  border-radius:5px 5px 0 0;
  background:var(--tab-indicator);
}

### RECOMMENDATION

A question, answered here; nothing is changed.

The rule (`src/public/header-tab-bar-m3.css`) draws the open tab's underline, the 5 px green bar (`--tab-indicator`) with rounded top corners at the tab's bottom edge.
The `::after` box is absolutely positioned inside the tab (`.tab-bar .tab` is `position:relative`), so `left` and `right` are its distances from the tab's left and right edges:

- `left:16px` starts the underline 16 px in from the tab's left edge;
- `right:16px` ends it 16 px in from the tab's right edge;
- with no `width` given, the underline is as wide as the tab less 32 px.
  The tab has `padding:0 16px`, so the underline spans exactly the tab's content (its label, or icon and label), not the padding.
  Larger values make the underline shorter; `0` makes it as wide as the whole tab.

Narrower layouts set their own insets for the home Tab Bar (`#tabBar`) and the admin tabs, to match their tabs' padding:

- `header-tab-bar-m3.css`: `#tabBar` (the home page's icon-over-label tabs) 12 px each side;
- `single-column-m3.css` (900 px and narrower): `left:0; right:10px`, matching those tabs' `padding:0 10px 2px 0`;
- `phone-m3.css` (640 px and narrower): `right:14px`;
- `phone-admin-m3.css` (640 px and narrower): the admin tabs 14 px each side.

Say "accept as is" to close this tweak, or add a tweak if you want the underline's length to change.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 12:28.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK78 Full-Width Tab Underline
[X] Resolved
[ ] Run Tests

For the tab-bar  
- as wide as the tab itself
- heioght of the underline 5px and the radius 5px

### RECOMMENDATION

The open tab's underline (`.tab-bar .tab.is-active::after`, `src/public/header-tab-bar-m3.css`) is 3 px tall with 3 px top corners, inset 16 px from each side of the tab, and narrower layouts set their own insets.

- Make it as wide as the tab: `left:0; right:0`, and remove the four inset overrides so every Tab Bar follows:
  the home `#tabBar` (12 px, `header-tab-bar-m3.css`), single column (`left:0; right:10px`, `single-column-m3.css`), phone (`right:14px`, `phone-m3.css`) and the admin tabs on a phone (14 px, `phone-admin-m3.css`).
- `height:5px` and `border-radius:5px 5px 0 0`: the radius on the top corners only, as in TWEAK77's snippet, so the bar's bottom edge stays flat on the Tab Bar's line.
- The phone card's extras tabs (`.extras-tab`) are not a Tab Bar and keep their 3 px underline.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 12:48.

- `src/public/header-tab-bar-m3.css`: `left:0; right:0; height:5px; border-radius:5px 5px 0 0`;
  the `#tabBar` inset rule removed.
- `src/public/single-column-m3.css`, `phone-m3.css`, `phone-admin-m3.css`: their inset rules removed.
- `tests/phone-sheets.test.ts`: the Tab Bar's underline expects the new values and no inset override;
  the extras tabs keep 3 px.
- `tests/single-column-sheets.test.ts`: expects no single-column inset.
- `tasks.md` T102.
- Checked in Edge against the running server: the open tab's underline is as wide as the tab (90 px at 1280 px, 65.7 px in the single column at 800 px), 5 px tall, radius `5px 5px 0 0`.
- Tests written, not run (Run Tests is empty).

## TWEAK79 Your Votes Tick In Dark
[X] Resolved
[ ] Run Tests

On Dark, the "Your Votes" icon has a white checkbox.  
The others have black elements. 

![alt text](image-26.png)

### RECOMMENDATION

The tab icons are two-tone: a disc in `#8093a7`, drawn in the label's colour, and the figure inside it in `#e8edf2`, which `src/public/header-tab-bar-m3.css` maps to the page's background (`--paper`; `--tab-bar-background` in the Tab Bar), so the figure is cut out of the disc.
Those rules match `fill="#e8edf2"` and `color="#e8edf2"`;
the Your Votes tick is a stroked path (`stroke="#e8edf2"`, in `index.html` and `pageTabBar.js`), so it kept its light grey, white on the dark Tab Bar.

Add the same two rules for the stroke: `.tab-icon [stroke="#e8edf2" i]{ stroke:var(--paper); }` and, in the Tab Bar, `stroke:var(--tab-bar-background)`.
In Light nothing visible changes (the grey becomes the white background).

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 13:04.

- `src/public/header-tab-bar-m3.css`: the two stroke rules.
- `tests/tab-bar-assets.test.ts`: the icon test checks both.
- `COLOR-CONTRAST.md`: Change log entry "the Your Votes tick in the background colour";
  `tasks.md` T103.
- Checked in Edge at 1280 × 900 against the running server, in Dark: the Your Votes tick computes to `rgb(10, 14, 11)`, the same as the Your Polls figure.
- Tests written, not run (Run Tests is empty).

## TWEAK80 Dark Roles As CrowdPoll Shades
[X] Resolved
[ ] Run Tests

Just as we did for the Light colors,  
I need to assign colors in the Dark palette to a crowdpoll-green shade if the existing color is close.  
Please suggest any candidates and I will then approve the ones I want changed.  

```css
:root[data-theme="dark"]{
  color-scheme:dark;

  --md-sys-color-primary:#94D5A8;
  --md-sys-color-on-primary:#00391E;
  --md-sys-color-primary-container:#0D5130;
  --md-sys-color-on-primary-container:#AFF1C3;
  --md-sys-color-secondary:var(--crowdpoll-green-40-percent);
  --md-sys-color-on-secondary:#213527;
  --md-sys-color-secondary-container:#374B3D;
  --md-sys-color-on-secondary-container:var(--crowdpoll-green-20-percent);
  --md-sys-color-tertiary:#FFB956;
  --md-sys-color-on-tertiary:#462B00;
  --md-sys-color-tertiary-container:#643F00;
  --md-sys-color-on-tertiary-container:#FFDDB5;
  --md-sys-color-error:#FFB4AB;
  --md-sys-color-on-error:#690005;
  --md-sys-color-surface:#0F1511;
  --md-sys-color-on-surface:#FFFFFF;
  --md-sys-color-on-surface-variant:var(--crowdpoll-green-30-percent);
  --md-sys-color-surface-container-low:#181D19;
  --md-sys-color-surface-container-lowest:#0A0F0B;
  --md-sys-color-surface-container:#1C211D;
  --md-sys-color-surface-container-high:#262B27;
  --md-sys-color-surface-container-highest:#313631;
  --md-sys-color-outline:var(--crowdpoll-green-70-percent);
  --md-sys-color-outline-variant:#414942;

  --md-sys-color-inverse-surface:var(--crowdpoll-green-20-percent);
  --md-sys-color-inverse-on-surface:#2C322D;
  --md-sys-color-inverse-primary:var(--crowdpoll-green-100-percent);

  --ink:var(--md-sys-color-on-surface);
  --paper:#0A0E0B;
  --paper-raised:var(--md-sys-color-surface-container);
  --moss:var(--md-sys-color-primary);
  --line:#4A524B;
  --track:var(--md-sys-color-surface-container-highest);
  --choice-unselected:var(--md-sys-color-surface-container-highest);
  --choice-edge:var(--md-sys-color-outline);
  --muted:var(--md-sys-color-on-surface-variant);
  --shadow:none;
  --card-lift-edge:#2178F5;
  --card-lift-glow:#55A6FF;

  --page-glow-1-color:var(--crowdpoll-green-30-percent);    /* page background */
  --page-glow-1-strength:0%;      /* page background */
  --page-glow-2-color:var(--crowdpoll-green-30-percent);    /* page background */
  --page-glow-2-strength:0%;       /* page background */
  --page-glow-3-color:var(--crowdpoll-green-30-percent);    /* page background */
  --page-glow-3-strength:0%;       /* page background */
  --page-glow-4-color:var(--crowdpoll-green-30-percent);    /* page background */
  --page-glow-4-strength:0%;       /* page background */

  --header-background:var(--paper);                                   /* header */
  --header-divider:var(--md-sys-color-outline-variant);               /* header: line under it, pages without a Tab Bar */
  --header-text:var(--md-sys-color-on-surface);                       /* header: search icon and text, user name */
  --header-link:var(--md-sys-color-primary);                          /* header: nav link, outlined button */
  --header-button:var(--md-sys-color-primary);                        /* header: filled button */
  --on-header-button:var(--md-sys-color-on-primary);                  /* header: filled button's text */
  --search-field-background:var(--md-sys-color-surface-container-high); /* the header's and the Search tab's search fields */

  --tab-bar-background:var(--paper);                                  /* Tab Bar */
  --tab-bar-divider:var(--md-sys-color-on-surface);              /* Tab Bar: line under it */
  --tab-text:var(--md-sys-color-primary);                          /* Tab Bar: other tabs */
  --tab-active-text:var(--md-sys-color-on-surface);                      /* Tab Bar: the open tab */
  --tab-indicator:var(--md-sys-color-on-surface);                        /* Tab Bar: the open tab's underline */


  --icon-button-background:var(--md-sys-color-secondary-container);  /* filled icon buttons: Refresh, back arrow, phone vote bar */
  --poll-notes-background:var(--md-sys-color-surface-container-low); /* a card's notes and their Read more button */
  --tab-refresh-background:var(--icon-button-background);             /* Tab Bar: Refresh button */
  --tab-refresh-icon:var(--md-sys-color-on-secondary-container);      /* Tab Bar: Refresh icon */

  --header-glow-left-color:#94D5A8;     /* header: left glow */
  --header-glow-left-strength:0%;      /* header: left glow (0% turns it off) */
  --header-glow-right-color:#FFB956;    /* header: right glow */
  --header-glow-right-strength:0%;     /* header: right glow (0% turns it off) */
}

```

### RECOMMENDATION

Every literal colour in the Dark block of `src/public/m3-tokens.css` was compared with the eleven CrowdPoll green shades (colour difference ΔE in CIELAB; under about 10 is close, over 30 is a different colour), and each candidate's Required pairs in `COLOR-CONTRAST.md` were checked.
The shades run from the brand green toward white, so they can stand in only for Dark's light and mid colours, not its near-black surfaces.

Candidates, closest first (approve any subset, e.g. "tweak a, b, c, g"):

- **a** `--md-sys-color-primary-container` #0D5130 → **100%** #2C6A46 (ΔE 10.2, the closest):
  the "Voted" invitee chip and the card-shell badge.
  Its text, `on-primary-container` #AFF1C3, keeps 4.97:1 on it (from 7.24:1).
  Frozen in Dark, so its Frozen row changes, as the Light ones did.
- **b** `--md-sys-color-on-primary-container` #AFF1C3 → **20%** #D5E1DA (ΔE 28.0):
  the text on those chips.
  20% is the nearest shade that keeps 4.5:1 on either fill: 6.98:1 on `#0D5130`, 4.79:1 on 100% with **a**;
  30% and 40% would fall to 4.08:1 and 3.44:1 with **a**.
  Frozen in Dark.
- **c** `--md-sys-color-primary` #94D5A8 → **50%** #96B5A3 (ΔE 20.7):
  Dark's accent: links, the header's link and button, `--moss`, focus outlines, green icons, Read more, the Tab Bar's other tabs (your edit) and the header's left glow colour.
  A greyer, less saturated green; every pair still passes: 7.34:1 on the card, 7.68:1 on the notes, 8.73:1 on the page, and `on-primary` #00391E 5.88:1 on it (from 7.69:1).
  Frozen in Dark (`--moss` too).
- **d** `--md-sys-color-secondary-container` #374B3D → **100%** #2C6A46 (ΔE 22.3):
  the filled icon buttons (Refresh, back arrow, phone vote bar) and an open admin row.
  Brighter and greener than today; its 20% glyph and text keep 4.79:1 (from 6.98:1).
- **e** `--line` #4A524B → **90%** #417959 (ΔE 26.5):
  card and field borders turn from grey to green, 3.80:1 on the page (from 2.41:1).
 g
- e, **g** Clean-up, no visible change: the Dark block declares the four page glows twice;
  the first set (#3D5A46, #E8A33D, strengths 6–8%) is overridden by your later 30%-green set at 0% and can be removed.

Not candidates (ΔE over 30, or not a green): the surfaces, `--paper` and `inverse-on-surface` (near-black);
`on-primary`, `on-secondary` (dark text on light fills: 100% would drop `on-primary` to 3.79:1 on `primary`);
the tertiary (amber) and error (red) families;
the card-lift blues;
`on-surface`, white since TWEAK73.

Whatever is approved, the work also brings in line your hand edits to the Dark Tab Bar tokens (`--tab-text` primary, `--tab-active-text` and `--tab-indicator` on-surface, `--tab-bar-divider` on-surface):
`tests/m3-assets.test.ts` still expects TWEAK75's values in both schemes and will be updated to yours (they all pass their pairs: the other tabs 11.42:1, the open tab and underline 19.43:1 on the Tab Bar).

### ACCEPTED RECOMMENDATION

Options a, b, c, d, e, f and g chosen by "tweak a, b, c, d, e, f, g";
a, b, c, d, f and g applied, e not (below); 2026-11-25 13:31.

- `src/public/m3-tokens.css`, the Dark block:
  - `--md-sys-color-primary` 50%, `--md-sys-color-primary-container` 100%, `--md-sys-color-on-primary-container` 20%, `--md-sys-color-secondary-container` 100%, `--md-sys-color-outline-variant` 90%;
  - **e not applied**: `--line` stays `#4A524B`.
    Its Required pairs (a card's border on the card and on the page) ask 1.5 to under 3:1, which the candidate list missed;
    90% is 3.80:1 on the page and 3.19:1 on the card, and 100% 3.01:1 on the page, so no shade fits.
  - `--header-glow-left-color` is `var(--md-sys-color-primary)`, so it follows the accent;
  - the first, overridden set of page glows removed.
- `COLOR-CONTRAST.md`: the Dark Frozen values of `primary`, `primary-container`, `on-primary-container` and `--moss`;
  Change log entry "five Dark roles as CrowdPoll shades".
- `tests/color-contrast.test.ts`: the role test checks the five Dark values.
- `tests/m3-assets.test.ts`, brought in line with your token edits as well:
  - the header and Tab Bar test reads each token's last declaration per scheme and expects your values (`--tab-text` primary; `--tab-active-text`, `--tab-indicator` and `--tab-bar-divider` on-surface; Light's header and Tab Bar on `--header-paper`);
  - the page glow test expects four glows in the 30% green, 100% in Light and 0% in Dark, at their current sizes and centres, fading at 100%, and no literal glow colour.
- `tasks.md` T104.
- Checked in Edge at 1280 × 900 against the running server, in Dark: `primary` `#96B5A3` (an inactive tab `rgb(150, 181, 163)`), `primary-container` and `secondary-container` `#2C6A46`, `on-primary-container` `#D5E1DA`, `outline-variant` `#417959`, `--line` `#4A524B`, the page glow the 30% green.
- Tests written, not run (Run Tests is empty).

## TWEAK81 Dark Shades Not Seen In m3-tokens.css
[-] Resolved (accepted as-is)
[ ] Run Tests

I'm looking at m3-tokens.css and the Dark scheme's values  
and I don't see the crowdpoll-green-P-percent contants. 

```css
:root[data-theme="dark"]{
  color-scheme:dark;

  --md-sys-color-primary:#94D5A8;
  --md-sys-color-on-primary:#00391E;
  --md-sys-color-primary-container:#0D5130;
  --md-sys-color-on-primary-container:#AFF1C3;
```
  

### RECOMMENDATION

A question, answered here; nothing is changed.

The shades are in the file on disk: `src/public/m3-tokens.css` in `C:/crowdPoll/color-scheme`, saved by TWEAK80 at 13:33, has in its Dark block (from line 123):

- `--md-sys-color-primary:var(--crowdpoll-green-50-percent);`
- `--md-sys-color-primary-container:var(--crowdpoll-green-100-percent);`
- `--md-sys-color-on-primary-container:var(--crowdpoll-green-20-percent);`
- `--md-sys-color-secondary-container:var(--crowdpoll-green-100-percent);`
- `--md-sys-color-outline-variant:var(--crowdpoll-green-90-percent);`

and Edge, against the running server, computes those values in Dark.
The text quoted in this tweak (`#94D5A8`, `#0D5130`, `#AFF1C3`) is the block as it was before TWEAK80, so the copy being looked at is not the saved file:

- most likely an editor tab opened before 13:33 that has not reloaded it (in VS Code, "File: Revert File" reloads it from disk; if the tab has unsaved edits of yours, copy them out first, since saving that tab would put the old Dark values back over TWEAK80);
- or another checkout: `C:/crowdPoll/481-640px`, `641-900px`, `641px+`, `admin-search` and `deep-links` each have their own `src/public/m3-tokens.css` without the shades;
  `dist/public/m3-tokens.css` here is an old minified build (2026-11-20), also without them.

Say "accept as is" to close this tweak once the editor shows the shades.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 13:43.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK82 Was The Dark Block Overwritten
[-] Resolved (accepted as-is)
[ ] Run Tests

Did I mistakenly overwrite the Dark block in `m3-tokens.css`?  

Here is a screenshot of the Git diff:  
![alt text](image-27.png)

### RECOMMENDATION

A question, answered here; nothing is changed.

No: the file on disk is not overwritten.
`src/public/m3-tokens.css` was last written at 13:33:30, by TWEAK80, and its Dark block (from line 123) still has the shades:
`--md-sys-color-primary:var(--crowdpoll-green-50-percent);`, `--md-sys-color-primary-container:var(--crowdpoll-green-100-percent);`, `--md-sys-color-on-primary-container:var(--crowdpoll-green-20-percent);`, `--md-sys-color-secondary-container:var(--crowdpoll-green-100-percent);`, `--md-sys-color-outline-variant:var(--crowdpoll-green-90-percent);`.

The screenshot's right-hand side is the editor's copy of the file, not the disk:
it has TWEAK73's `on-surface:#FFFFFF` (11:06) but none of TWEAK80 (13:33), so the editor holds the file as it was between those times and has not reloaded it.
If that copy is unsaved (a dot on the tab), saving it would put the old Dark values back over TWEAK80;
if it is not, it is only stale.

- To see the disk version: close the diff and the `m3-tokens.css` tab without saving, or run "File: Revert File" on it, then reopen the diff.
- If that tab has edits of yours made since 13:33, copy them out first, revert, and paste them back.

Say "accept as is" to close this tweak once the diff shows the shades.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 13:53.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK83 The Container Pair Contrast
[-] Resolved (accepted as-is)
[ ] Run Tests

Provide more detail about this:  
```
Its text, `on-primary-container` #AFF1C3, keeps 4.97:1 on it (from 7.24:1).
```

### RECOMMENDATION

A question, answered here; nothing is changed.

The sentence is from TWEAK80's option **a**, and describes a pair of Material 3 roles used together: a fill, `--md-sys-color-primary-container`, and the text or icon drawn on it, `--md-sys-color-on-primary-container`.

- **Where the pair is used (Dark and Light)**:
  - the "Voted" chip in a poll admin card's invitee list (`.invitee-chip[data-status="Voted"]`, `admin-card-m3.css`): the word "Voted" on the fill;
  - the round lock badge at the top of the sign-in cards (`.card-shell-badge`, `card-shell-m3.css`): the 20 px lock icon on the fill.
- **What the ratio is**: WCAG's contrast ratio between two colours' luminances, from 1:1 (identical) to 21:1 (black on white).
  Text needs 4.5:1 (WCAG AA) and an icon 3:1, so the chip's word sets the bar at 4.5:1.
- **The numbers, in Dark**:
  - before TWEAK80: `#AFF1C3` (pale mint) on `#0D5130` (deep green): 7.24:1;
  - option **a** alone, the fill to the 100% green `#2C6A46`, a lighter green, with the text unchanged: 4.97:1, still above 4.5:1, which is what "keeps 4.97:1" meant;
  - with option **b** as well (applied): the text to the 20% green `#D5E1DA` on the 100% fill: **4.79:1**, the pair as it is now, still above 4.5:1.
  The lighter fill brings the two colours closer in luminance, so the contrast falls, from 7.24:1 to 4.79:1;
  that is why **b** had to be 20%: 30% and 40% would have been 4.08:1 and 3.44:1, below 4.5:1.
- **In Light** (unchanged by TWEAK80): the 100% green `#2C6A46` on the 40% green `#ABC3B5`, 3.44:1, enough for the badge's icon but below 4.5:1 for the chip's word (see the 2026-11-24 Change log entry "eight Light roles as CrowdPoll shades, or black" in `COLOR-CONTRAST.md`).
  The pair has no Required pair row in `COLOR-CONTRAST.md`, so the test does not hold it to 4.5:1;
  both of its colours are Frozen, so their values are pinned.

Say "accept as is" to close this tweak, or add a tweak to give the pair a Required pair row or change either colour.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 14:05.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK84 Uses Of --moss
[-] Resolved (accepted as-is)
[ ] Run Tests

provide details on the use of 
--moss




### RECOMMENDATION

A question, answered here; nothing is changed.

`--moss` is the brand green's name in the site's original, pre-Material 3 palette (the Poll Card style reference); the M3 layers use `--md-sys-color-primary` instead.

- **Where it is defined**:
  - Light: the legacy `:root` palettes of `site.css`, `pollCard.css` and `tabs.css`, each `var(--crowdpoll-green-100-percent)` (`#2C6A46`);
    `m3-tokens.css`'s Light block does not set it;
  - Dark: `m3-tokens.css`, `--moss:var(--md-sys-color-primary)`, so the 50% green `#96B5A3` since TWEAK80.
- **Where it is used** (all in `site.css`):
  - the 2 px focus outline of the sign-in and other shell cards' controls (`.card-shell-close`, `.card-shell-action .btn-primary`, and any focusable element in `.card-shell-body`);
    `card-shell-m3.css` gives its text fields, checkboxes and sign-in provider buttons their own focus style, so `--moss` draws the focus ring of the close button, the action button and the links;
  - the maximize button's focus outline (`.maximize-btn:focus-visible`), but on a poll card `pollCard-m3.css` overrides it with a 3 px `--md-sys-color-secondary` outline, so there it no longer shows;
  - `.avatar-icon:hover` colour: no page or script renders an `.avatar-icon` any more, so the rule is unused.
- **Its rules**: `COLOR-CONTRAST.md` lists it as Frozen (`#2C6A46` Light, `#96B5A3` Dark), so `tests/color-contrast.test.ts` pins both;
  its sibling `--moss-dark` (100% in both schemes) colours the header button's legacy hover and the legacy active tab and pill text.

Say "accept as is" to close this tweak, or add a tweak if you want the unused `.avatar-icon:hover` rule removed or the shell cards' focus rings moved to an M3 role.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 14:48.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK85 Replace --moss
[X] Resolved
[ ] Run Tests

As a followup to TWEAK84,  
what do you suggest to replace it with existing variable(s).

### RECOMMENDATION

`--moss` has two live uses, both focus outlines in `site.css` (the shell cards' close button, action button and links;
the maximize button, already overridden on poll cards), and one dead one (`.avatar-icon:hover`).
Every page loads `m3-tokens.css`, so `site.css` can name an M3 role directly.

Common to both options:

- delete the unused `.avatar-icon:hover` rule;
- remove `--moss` from the legacy palettes of `site.css`, `pollCard.css` and `tabs.css` and from the Dark block of `m3-tokens.css`;
  `--moss-dark` stays (it has its own uses);
- `COLOR-CONTRAST.md`: drop the `--moss` Frozen row (`--md-sys-color-primary`, which it mirrors, stays Frozen), and a Change log entry;
- tests: `tests/color-contrast.test.ts`'s legacy palette test stops expecting `--moss` and checks it is gone;
  the focus rules are checked for their new value.

Options:

- **a** _(recommended)_: the site's Material 3 focus ring, `outline:3px solid var(--md-sys-color-secondary)`, as the poll card's buttons, the back arrow and back-to-top already draw it.
  - Pros: one focus ring across the site;
    the maximize button's ring then matches its override everywhere.
  - Cons: a visible change on the shell cards: 3 px instead of 2 px, and in Dark the 40% green instead of the 50% green (Light stays the 100% green).
- **b**: `var(--md-sys-color-primary)` in place of `var(--moss)`, keeping 2 px.
  - Pros: no visible change at all (`--moss` is `primary`'s value in both schemes).
  - Cons: the shell cards keep a focus ring that differs from the rest of the site.

### ACCEPTED RECOMMENDATION

Option a accepted by "tweak a", 2026-11-25 14:50.

- `src/public/site.css`: the shell cards' focus outline (close button, action button, anything focusable in the body) and the maximize button's are `outline:3px solid var(--md-sys-color-secondary)`;
  `.avatar-icon:hover` removed;
  `--moss` removed from its palette.
- `src/public/pollCard.css`, `tabs.css`, `m3-tokens.css` (Dark): `--moss` removed;
  `--moss-dark` stays.
- `tests/color-contrast.test.ts`: the legacy palette test expects no `--moss` in the four sheets and checks both focus outlines.
- `COLOR-CONTRAST.md`: the `--moss` Frozen row dropped, the legacy palettes note updated, Change log entry "`--moss` retired";
  `ARCHITECTURE.md`, `CLAUDE_COMPLETE.md` and `data-model.md` no longer list it;
  `tasks.md` T105.
- Checked against the running server: `/site.css` serves both outlines as `3px solid var(--md-sys-color-secondary)` and no `--moss` (headless Edge does not show `:focus-visible` for a scripted focus, so the ring itself was not seen).
- Tests written, not run (Run Tests is empty).

## TWEAK86 Retire --moss-dark
[X] Resolved
[ ] Run Tests

It looks like
--moss-dark 
is always just set to 
--crowdpoll-green-100-percent

Can we eliminate it and just use `--crowdpoll-green-100-percent` wherever `--moss-dark` is currently used?

### RECOMMENDATION

Yes: `--moss-dark` is `var(--crowdpoll-green-100-percent)` in each legacy palette that defines it (`site.css`, `pollCard.css`, `tabs.css`), and nothing redefines it for Dark, so it is the 100% green in both schemes.
It has three uses:

- `site.css`: `.btn-header-primary:hover` background (the header button's legacy hover);
- `tabs.css`: the legacy active tab's text and the legacy pill's text.

Name `--crowdpoll-green-100-percent` in those three places and remove `--moss-dark` from the three palettes: nothing changes on screen.
Its Frozen row in `COLOR-CONTRAST.md` goes, since the shade is already pinned by the shades test;
the docs that list it (`ARCHITECTURE.md`, `CLAUDE_COMPLETE.md`, `data-model.md`) follow.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 14:53.

- `src/public/site.css`: the header button's hover is `var(--crowdpoll-green-100-percent)`;
  `--moss-dark` removed from its palette.
- `src/public/tabs.css`: the active tab's and the pill's text are `var(--crowdpoll-green-100-percent)`;
  `--moss-dark` removed.
- `src/public/pollCard.css`: `--moss-dark` removed (it had no use there).
- `tests/color-contrast.test.ts`: the legacy palette test expects neither `--moss` nor `--moss-dark`, and the three uses on the shade.
- `COLOR-CONTRAST.md`: Frozen row dropped, legacy palettes note updated, Change log entry "`--moss-dark` retired";
  `ARCHITECTURE.md`, `CLAUDE_COMPLETE.md`, `data-model.md`;
  `tasks.md` T106.
- Tests written, not run (Run Tests is empty).

## TWEAK87 CrowdPoll Tans
[X] Resolved
[ ] Run Tests

As you can see, I am in the process of defining all colors in terms of:  
- crowdpoll-green-<p>-percent
- white
- black

To this I am adding these three colors:  
--crowdpoll-tan-dark: #7A6226
--crowdpoll-tan-medium: #DEB345
--crowdpoll-tan-light: #FFCD50

Please define these alongside the crowdpoll-green variables.  
I will then begin replacing other colors with these in subsequent tweaks.   

This excludes the bar palettes which are not considered part of the branding. 

### RECOMMENDATION

Define the tans exactly as the green shades are kept:

- `src/public/m3-tokens.css`: `--crowdpoll-tan-dark:#7A6226;`, `--crowdpoll-tan-medium:#DEB345;` and `--crowdpoll-tan-light:#FFCD50;` in the plain `:root` block, under the green shades, with a comment;
- `src/brandColors.ts`: their server copies, `CROWDPOLL_TAN_DARK`, `CROWDPOLL_TAN_MEDIUM` and `CROWDPOLL_TAN_LIGHT`, for the emails;
- `tests/color-contrast.test.ts`: each tan defined once, equal to its server copy in both schemes, and its hex spelled in no other stylesheet (none does today), so later tweaks name the tans with `var()`;
- `COLOR-CONTRAST.md`: a tan table under the green shades' table, noting that the result bars' palettes are not brand colours.

Nothing uses the tans yet, so nothing changes on screen.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 14:55.

- `src/public/m3-tokens.css`: the three tans after `--crowdpoll-green-100-percent`.
- `src/brandColors.ts`: `CROWDPOLL_TAN_DARK`, `CROWDPOLL_TAN_MEDIUM`, `CROWDPOLL_TAN_LIGHT`.
- `tests/color-contrast.test.ts`: the shades test's list of server constants includes the tans;
  new test "defines each CrowdPoll tan once in m3-tokens.css, as src/brandColors.ts holds it, and spells its hex nowhere else".
- `COLOR-CONTRAST.md`: the tan table and the Change log entry "CrowdPoll tans defined";
  `tasks.md` T107.
- Tests written, not run (Run Tests is empty).

## TWEAK88 Other Reds In The UI
[-] Resolved (accepted as-is)
[ ] Run Tests

Besides the red colors listed below, are there any other UI elements that are rendered in a shade of red?  
--md-sys-color-error:#FFB4AB;
--md-sys-color-on-error:#690005;
RESULTS_PALETTE
RESULTS_PALETTE_DARK
NEGATIVE_COLOR
NEGATIVE_COLOR_DARK


### RECOMMENDATION

A question, answered here; nothing is changed.

Every colour literal in `src/public` (CSS, JS, HTML, SVG) and the email templates was scanned for reds (hue within 20° of red, not grey).
Besides the listed ones (Dark `error` / `on-error`, the bar palettes, `NEGATIVE_COLOR` / `NEGATIVE_COLOR_DARK`), these are red:

- **Light `--md-sys-color-error` `#BA1A1A`** (`m3-tokens.css`; its text partner `on-error` is white):
  every error drawn through the M3 layers, in both schemes by their own values: the add-your-own row's error line, the poll card's refused-vote message, the shell cards' error status and its field underline, the profile editor's errors, Site Settings' error, and the admin card's invalid fields, counters over their limit, failed invitees and Remove buttons.
- **The logo red `#EC0606`**: the red figure of the CrowdPoll logo in the header (inline SVG in `app.js`), `favicon.svg`, `og-logo.svg`, and the raster `og-image.png` and `email-logo.png`;
  it is also the value of `SEMANTIC_NEGATIVE_COLOR` and `SEMANTIC_NEGATIVE_COLOR_DARK` in `pollCard.js`, the No bar.
- **Light page glows 3 and 4, `#fa706e`** (salmon red, 50%), the bottom-right and bottom-left glows:
  `m3-tokens.css` lines 111–114, your recent edit, which overrides the 30% green set just above them in the Light block.
  (`#FC9E9E` on line 123 is only a comment.)
- **Legacy error reds in `site.css`**, both shadowed in practice:
  `.poll-vote-error` `#B0242E` (overridden on a card by `pollCard-m3.css`'s `error`) and `.error` `#b3261e` (its one user, the shell cards' status, is overridden by `card-shell-m3.css`).
  They show only if an M3 layer failed to load.
- **Third-party logos, fixed by their owners' brand rules**: Google's red `#EA4335` (`oauth/google.svg`) and Microsoft's red-orange square `#F25022` (`oauth/microsoft.svg`) on the sign-in buttons.

Say "accept as is" to close this tweak, or add a tweak to change any of them.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 15:10.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK89 CrowdPoll Red And Green
[X] Resolved
[ ] Run Tests

The NEGATIVE_COLOR and AFFIRMATIVE_COLOR used in the poll bars are branding colors.  
The YES and NO bar colors are used in the logo.  

  NEGATIVE_COLOR: #EC0606
  AFFIRMATIVE_COLOR  #006120" 

In light of this,   
alongside the crowdpoll-green vaiables, 
define:  
crowdpoll-red: #EC0606
crowdpoll-green: #006120

Then set the colors of all of these as crowdpoll-red:  

- **Light `--md-sys-color-error` #BA1A1A** (`m3-tokens.css`; its text partner `on-error` is white):
- **The logo red #EC0606**: the red figure of the CrowdPoll logo in the header (inline SVG in `app.js`), `favicon.svg`, `og-logo.svg`, and the raster `og-image.png` and `email-logo.png`;
  it is also the value of `SEMANTIC_NEGATIVE_COLOR` and `SEMANTIC_NEGATIVE_COLOR_DARK` in `pollCard.js`, the No bar.
- **Light page glows 3 and 4, #fa706e** (salmon red, 50%), the bottom-right and bottom-left glows:
  `m3-tokens.css` lines 111–114, your recent edit, which overrides the 30% green set just above them in the Light block.
- **Legacy error reds in `site.css`**, both shadowed in practice:
  `.poll-vote-error` #B0242E (overridden on a card by `pollCard-m3.css`'s `error`) and `.error` #b3261e (its one user, the shell cards' status, is overridden by `card-shell-m3.css`).
  They show only if an M3 layer failed to load.






### RECOMMENDATION

- Define `--crowdpoll-red:#EC0606;` and `--crowdpoll-green:#006120;` in `m3-tokens.css` beside the shades and tans, with `CROWDPOLL_RED` and `CROWDPOLL_GREEN` in `src/brandColors.ts`;
  `src/polls/barPalette.ts`'s `NEGATIVE_COLOR`, `NEGATIVE_COLOR_DARK` and `AFFIRMATIVE_COLOR` import them.
- Name `var(--crowdpoll-red)` in place of each listed red that CSS can reach:
  - Light `--md-sys-color-error` (`#BA1A1A`);
  - the page glows 3 and 4, now `#EC0606` in both schemes after your edit (four declarations);
  - `site.css`'s `.poll-vote-error` (`#B0242E`) and `.error` (`#b3261e`);
  - the header logo and wordmark: their `fill="#EC0606"` and `fill="#006120"` attributes stay as hooks, and `header-tab-bar-m3.css` fills them from the tokens, as it already does for the wordmark's black in Dark;
  - and, being the No and Yes colours, the Live Results icon's red and green bars in `pollCard.css`.
- What cannot read a custom property keeps the same hex, pinned to the constants by a test: `favicon.svg` and `og-logo.svg` (standalone images), `og-image.png` and `email-logo.png` (already that red), and `pollCard.js`'s `SEMANTIC_NEGATIVE_COLOR`, `_DARK` and `SEMANTIC_AFFIRMATIVE_COLOR` (its bar arithmetic needs a hex).
- Contrast: the Light error red falls from 6.46:1 to 4.57:1 on white, just above 4.5:1, and below it on the green tints (3.96:1 on the 10% green, 4.27:1 on the 5%), should error text ever sit on them;
  no Required pair covers error text, so no test fails.
- Naming: `--crowdpoll-green` (`#006120`) is a different colour from `--crowdpoll-green-100-percent` (`#2C6A46`), the base of the shades.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 15:32.

- `src/public/m3-tokens.css`: the two colours;
  Light `--md-sys-color-error:var(--crowdpoll-red)`;
  `--page-glow-3-color` and `--page-glow-4-color` name it in both schemes.
- `src/public/site.css`: `.poll-vote-error` and `.error` name it.
- `src/public/pollCard.css`: the Live Results icon's No and Yes bars name red and green.
- `src/public/header-tab-bar-m3.css`: `.brand svg [fill="#EC0606" i]` and `[fill="#006120" i]` take the tokens.
- `src/brandColors.ts`: `CROWDPOLL_RED`, `CROWDPOLL_GREEN`;
  `src/polls/barPalette.ts` imports them.
- `tests/color-contrast.test.ts`: new test "defines CrowdPoll red and green once, as the server holds them, and every stylesheet names them" (no stylesheet spells either hex as a value, none keeps the four replaced reds, the light error is the red, `pollCard.js`'s constants and the two SVGs match);
  the server-constant list includes them.
- `tests/poll-card-assets.test.ts`: the Live Results bars expect the tokens.
- `tests/m3-assets.test.ts`: the page glow test expects each glow to name a brand colour at a percentage strength, so it follows your glow tuning.
- `COLOR-CONTRAST.md`: the red and green table and the Change log entry "CrowdPoll red and green";
  `tasks.md` T108.
- Checked in Edge at 1280 × 900 against the running server: Light `error` and both schemes' glow 3 are `#EC0606`, Dark `error` still `#FFB4AB`;
  the header logo's figures compute to `rgb(236, 6, 6)` and `rgb(0, 97, 32)` in both schemes.
- Tests written, not run (Run Tests is empty).

## TWEAK90 Disabled Tab And Inert Nav Link
[-] Resolved (accepted as-is)
[ ] Run Tests

Please expalin these two:  
```
.tab-bar .tab[aria-disabled="true"]{
  opacity:1;
  color:color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent);
}

.header-nav-link.is-inert{
  opacity:1;
  color:color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent);
}
```



### RECOMMENDATION

A question, answered here; nothing is changed.

Both rules (`src/public/header-tab-bar-m3.css`) draw a control that cannot be used in Material 3's **disabled** style: its content in `on-surface` at 38% opacity.

- **`color:color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent)`** mixes the text colour with transparency, so the label (and its icon, which takes `currentColor`) is 38% opaque over whatever is behind it:
  black over the white Tab Bar in Light, a mid grey (about `#9E9E9E`);
  white over the near-black Tab Bar in Dark, a dim grey (about `#676A68`).
  38% is M3's disabled-content opacity; WCAG exempts disabled controls from the contrast minimum, so no Required pair covers it.
- **`opacity:1`** cancels an older dimming so the control is not dimmed twice:
  the legacy `site.css` `.is-inert` sets `opacity:0.5`, and `tabs.css` dims a `:disabled` tab to `.45`;
  the 38% colour alone now does the dimming.

**`.tab-bar .tab[aria-disabled="true"]`** — a personal tab while signed out:
on the pages that draw the Tab Bar themselves (`pageTabBar.js`: `/admin`, `/profile` and `/settings`), Your Polls, Shared With You, Your Votes, Following and Live Results get `aria-disabled="true"`, the tooltip "Log in to use this tab" and a link to `/login`.
`aria-disabled` rather than `disabled` keeps the tooltip and the link working;
the next rule gives it `cursor:not-allowed`, and the hover and ripple layers are switched off for it.

**`.header-nav-link.is-inert`** — the header's "Create Poll" link, made inert:
no script adds `is-inert` to that link today (the signed-out case now uses `aria-disabled` on the avatar menu's Create Poll item instead), so the rule is unused;
it is kept in case the link is made inert again, and could be removed.

Say "accept as is" to close this tweak, or add a tweak to remove the unused `.header-nav-link.is-inert` rule or change the disabled look.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 15:40.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK91 Invitee Chips In Tan
[X] Resolved
[ ] Run Tests

Update these:  

.poll-admin-card .invitee-chip[data-status="Invited"]{
  background:var(--crowdpoll-tan-dark);
  color:#000000;
}
.poll-admin-card .invitee-chip[data-status="Accepted"]{
  background:var(--crowdpoll-tan-medium);
  color:#000000;
}
.poll-admin-card .invitee-chip[data-status="Voted"]{
  background:var(--crowdpoll-tan-light);
  color:#000000;
}






### RECOMMENDATION

The three status chips in a poll admin card's invitee list (`src/public/admin-card-m3.css`) are today `secondary-container` (Invited), `tertiary-container` (Accepted) and `primary-container` (Voted), each with its `on-` partner;
the requested rules give them the three tans with black text in both schemes.
The contrast of black text on each tan:

- Invited, `--crowdpoll-tan-dark` `#7A6226`: **3.60:1**, below the 4.5:1 that text needs (white is 5.83:1);
- Accepted, `--crowdpoll-tan-medium` `#DEB345`: 10.64:1;
- Voted, `--crowdpoll-tan-light` `#FFCD50`: 14.10:1.

Options:

- **a** _(recommended)_: as requested, except the Invited chip's text in white (`#FFFFFF`, 5.83:1), so every chip meets 4.5:1.
  - Pros: all three chips readable to WCAG AA, in both schemes.
  - Cons: Invited differs from the other two (white text, not black).
- **b**: exactly as requested, black on all three.
  - Pros: one text colour for the three chips.
  - Cons: Invited's label at 3.60:1 fails WCAG AA for text.

Either way: the colours are written as in the request (`var(--crowdpoll-tan-*)` and a literal black or white, which stay the same in both schemes);
Required pairs are added to `COLOR-CONTRAST.md` for each chip that meets 4.5:1, so `tests/color-contrast.test.ts` checks them;
a Change log entry;
a test that the three chip rules use the tans.

### ACCEPTED RECOMMENDATION

Option a accepted by "tweak a", 2026-11-25 16:01.

- `src/public/admin-card-m3.css`: Invited `--crowdpoll-tan-dark` with `#FFFFFF` text (5.83:1), Accepted `--crowdpoll-tan-medium` with `#000000` (10.64:1), Voted `--crowdpoll-tan-light` with `#000000` (14.10:1), in both schemes, with a comment.
- `tests/color-contrast.test.ts`: new test "draws the invitee chips in the tans, each label 4.5:1 from its chip in both schemes", which reads the three rules and computes each ratio.
  Required pairs name roles, and no black or white role stays the same in both schemes, so the check reads the chip rules themselves instead of adding table rows.
- `COLOR-CONTRAST.md`: Change log entry "the invitee chips in the tans";
  `tasks.md` T109.
- The primary container pair stays in use by the sign-in card's lock badge.
- Tests written, not run (Run Tests is empty).

## TWEAK92 Admin Buttons In Light Tan
[X] Resolved
[ ] Run Tests

For every button and icon on the /admin page 
that is currently:  
background
 --crowdpoll-green-100-percent:#2C6A46;

text 
#ffffff


Change it to:  
background
 --crowdpoll-tan-light:#FFCD50;

text 
#000000

### RECOMMENDATION

On `/admin`, these are filled with `--md-sys-color-primary` (the 100% green in Light) with `on-primary` (white in Light) on them:

1. a poll admin card's filled buttons, `.m3-filled-btn` and the card's `.btn-header-primary` (e.g. Save, Publish), and their hover (`admin-card-m3.css`);
2. the invitee list's Invite button, `.invitees-invite-btn` (`admin-card-m3.css`);
3. the admin search's Search button, `.admin-search-btn` (`admin-search-m3.css`);
4. a visited wizard step's numbered circle, `.is-visited .wizard-step-circle` (`admin-card-m3.css`);
5. a switch that is on, `.m3-switch:checked`, with its white handle (`admin-card-m3.css`);
6. a ticked search filter checkbox, `.admin-checkbox input:checked`, with its white tick (`admin-search-m3.css`).

Not on the list: the header's filled button (`--header-button`), which is site-wide, not the admin page's.
In Dark the same controls are the 50% green with black text.

Black on `--crowdpoll-tan-light` is 14.10:1, so every label passes.
The catch is the fill against the white card: 1.49:1.
A button is still found by its label, but a switch's or checkbox's on state, and which steps are visited, must stand 3:1 from their surroundings (WCAG 1.4.11), which the light tan cannot do on white.

Options:

- **a** _(recommended)_: items 1–3, the three kinds of button, in `--crowdpoll-tan-light` with `#000000` text, in both schemes, hover included;
  the step circles, switch and checkbox keep the green, since they show a state.
  - Pros: every button gets the tan, and every state stays visible.
  - Cons: the step circles, switches and checkboxes stay green beside tan buttons.
- **b**: items 1–6, everything listed, in both schemes.
  - Pros: no green fill left on `/admin`.
  - Cons: a visited step, a switch that is on and a ticked checkbox stand only 1.49:1 from the white card (below WCAG 1.4.11's 3:1).
- **c**: as **a**, Light only; Dark keeps its 50% green with black text.
  - Pros: Dark untouched.
  - Cons: the schemes differ in hue, not just tone.

Whichever is chosen: a Change log entry in `COLOR-CONTRAST.md`, a test that the chosen rules use the tan and black (and that black stands 4.5:1 on it), and `tasks.md` T110.

### ACCEPTED RECOMMENDATION

Option a accepted by "tweak a", 2026-11-25 16:08.

- `src/public/admin-card-m3.css`: `.poll-admin-card :is(.m3-filled-btn, .btn-header-primary)`, its hover and `.invitees-invite-btn` are `var(--crowdpoll-tan-light)` with `#000000` text (14.10:1), in both schemes, with a comment.
- `src/public/admin-search-m3.css`: `.admin-search-btn` the same.
- The visited step circle, the switch that is on and the ticked search checkbox keep `--md-sys-color-primary`.
- `tests/color-contrast.test.ts`: new test "fills the admin page's buttons with the light tan and black text, and leaves its state controls green";
  `tests/admin-search-assets.test.ts`: the Search button expects the tan and black.
- `COLOR-CONTRAST.md`: Change log entry "the admin page's buttons in the light tan";
  `tasks.md` T110.
- Checked that the running server serves the new rules (curl);
  headless Edge is not signed in, so `/admin` showed no buttons to measure.
- Tests written, not run (Run Tests is empty).

## TWEAK93 Remove The Tertiary Roles
[X] Resolved
[ ] Run Tests

These can be removed:  
  --md-sys-color-tertiary:#835400;
  --md-sys-color-on-tertiary:#FFFFFF;
  --md-sys-color-tertiary-container:#FFDDB5;
  --md-sys-color-on-tertiary-container:#643F00;

### RECOMMENDATION

Remove the four tertiary roles from both schemes of `src/public/m3-tokens.css`: the Light four you listed and their Dark counterparts (`#FFB956`, `#462B00`, `#643F00`, `#FFDDB5`).
Since TWEAK91 moved the Accepted invitee chip to the tan, no sheet or script reads any of them, and no Required pair or Frozen colour names them;
leaving the Dark four would keep roles nothing uses.
Dark `--header-glow-right-color` spells `#FFB956` on its own and is not affected.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 16:11.

- `src/public/m3-tokens.css`: the eight declarations removed (four per scheme).
- `tests/color-contrast.test.ts`: new test "sets no tertiary roles, which nothing reads", over every sheet and script in `src/public/`.
- `COLOR-CONTRAST.md`: Change log entry "the tertiary roles removed";
  `tasks.md` T111.
- Checked with a search that nothing in `src/` or `tests/` names a tertiary role (the git-ignored `dist/` build is stale and regenerated by the build).
- Tests written, not run (Run Tests is empty).

## TWEAK94 Card Shell Badge In Primary
[X] Resolved
[ ] Run Tests

Update this: 

.card-shell-badge{
  display:flex;
  align-items:center;
  justify-content:center;
  width:40px;
  height:40px;
  border-radius:50%;
  background:var(--md-sys-color-primary);
  color:var(--md-sys-color-on-primary);
}

### RECOMMENDATION

The rule today (`src/public/card-shell-m3.css`) uses `primary-container` with `on-primary-container`;
the requested rule uses `primary` with `on-primary`.
The badge is the round icon at the top of the sign-in and Terms cards (`cardShell.js`).
With your current tokens both schemes resolve to white on the 100% green, 6.45:1 (it was 3.44:1 in Light and 4.79:1 in Dark), so the icon is clearer in both.
After the change nothing reads `primary-container` or `on-primary-container`;
they stay, since `COLOR-CONTRAST.md` lists them as Frozen.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 16:22.

- `src/public/card-shell-m3.css`: `.card-shell-badge` is `var(--md-sys-color-primary)` with `var(--md-sys-color-on-primary)`.
- `tests/color-contrast.test.ts`: new test "draws the card-shell badge in primary with on-primary, its icon 3:1 or more in both schemes".
- `tests/color-scheme-contrast.test.ts`: the two tertiary pairs removed, a fix-up of TWEAK93 that its search missed.
- `COLOR-CONTRAST.md`: Change log entry "the card-shell badge in primary";
  `tasks.md` T112 (and T111 names the fix-up).
- Note: the Frozen table still gives Dark `primary` `#96B5A3` and `on-primary` `#00391E`, while your Dark block now sets the 100% green and `#FFFFFF`;
  the Frozen-colour test will fail on those two until one of them is changed.
- Checked in Edge on `/login` at 1280 × 900: the badge is `rgb(44, 106, 70)` with white in both schemes.
- Tests written, not run (Run Tests is empty).

## TWEAK95 Fold Secondary Into Primary
[X] Resolved
[ ] Run Tests

These:  
  --md-sys-color-secondary:var(--crowdpoll-green-100-percent);
  --md-sys-color-on-secondary:#FFFFFF;

can be replaced with these:  
  --md-sys-color-primary:var(--crowdpoll-green-100-percent);
  --md-sys-color-on-primary:#FFFFFF;

And then these can be removed:  
  --md-sys-color-secondary  
  --md-sys-color-on-secondary  

  --md-sys-color-secondary-container  
  --md-sys-color-on-secondary-container  


### RECOMMENDATION

**`secondary` and `on-secondary`** — these fold cleanly into `primary` and `on-primary`:
both resolve to the 100% green and `#FFFFFF` in both schemes with your current tokens, so nothing on screen changes.
`secondary` is every Material 3 focus ring (`outline:3px solid var(--md-sys-color-secondary)`, about 30 rules in 17 sheets);
`on-secondary` is read by nothing.

**`secondary-container` and `on-secondary-container`** — still widely used, and their uses need a home before the roles can go:
the tonal buttons, the open admin search row, the line graph's chips, Who voted, the back arrow's glyph, the phone card, and through `--icon-button-background` and `--tab-refresh-icon` the Refresh, back arrow and phone vote bar icon buttons.
They are Light 20% green with 100% text, Dark 100% with 20% text.
`primary-container` and `on-primary-container` have the same values except Light `primary-container`, which is 40%;
nothing reads the `primary-container` pair since TWEAK94.

Options:

- **a** _(recommended)_: do all of it with no visible change:
  - every `secondary` becomes `primary` and every `on-secondary-container`/`secondary-container` becomes `on-primary-container`/`primary-container`;
  - Light `--md-sys-color-primary-container` moves from 40% to 20% green, so the containers keep today's look;
  - the four secondary roles are removed from both schemes;
  - `COLOR-CONTRAST.md`: the Frozen row for `primary-container` changes in Light (`#ABC3B5` → 20% green), the two Required pairs naming `secondary-container` name `primary-container`, Change log;
  - tests that pin the secondary names (about ten files) follow.
  - Pros: the four roles go, as asked, and every colour stays as it is.
  - Cons: a Frozen colour changes (Light `primary-container`, unused today).
- **b**: only `secondary` → `primary` and `on-secondary` → `on-primary`, removing those two; the container pair stays.
  - Pros: no Frozen colour changes.
  - Cons: `secondary-container` and `on-secondary-container` remain.

Separately, as noted under TWEAK94: the Frozen table gives Dark `primary` `#96B5A3` and `on-primary` `#00391E`, while your Dark block sets the 100% green and `#FFFFFF`;
either option can bring the Frozen rows in line with your tokens at the same time if you say so.

### ACCEPTED RECOMMENDATION

Option a accepted by "tweak a", 2026-11-25 16:32.

- `src/public/m3-tokens.css`: the eight secondary declarations removed (four per scheme);
  Light `--md-sys-color-primary-container` is `var(--crowdpoll-green-20-percent)` (was 40%);
  Dark `--icon-button-background` and both `--tab-refresh-icon` name the primary container roles.
- 17 sheets (`admin-card-m3.css`, `admin-search-m3.css`, `back-arrow-m3.css`, `back-to-top-m3.css`, `card-shell-m3.css`, `discard-dialog-m3.css`, `empty-tab-line-m3.css`, `header-tab-bar-m3.css`, `line-graph-m3.css`, `live-idle-prompt-m3.css`, `phone-admin-m3.css`, `phone-card-m3.css`, `pollCard-m3.css`, `site-settings-m3.css`, `site.css`, `tabs-modal-m3.css`, `who-voted-m3.css`): `secondary` → `primary`, `secondary-container` → `primary-container`, `on-secondary-container` → `on-primary-container`.
- Tests following the names: `admin-search-assets`, `back-arrow-sheet`, `back-to-top-sheet`, `phone-sheets`, `poll-card-assets`, `m3-assets`;
  `color-scheme-contrast` drops the two secondary pairs;
  `color-contrast`: Light `primary-container` expects 20%, no secondary role may be set, and Dark `primary` expects the 100% green your Dark block now sets.
- `COLOR-CONTRAST.md`: Frozen `primary-container` Light `#D5E1DA`, the two Required pairs renamed, Change log entry "the secondary roles folded into primary";
  `tasks.md` T113.
- Still open, not asked for: the Frozen rows for Dark `primary` (`#96B5A3`) and `on-primary` (`#00391E`) differ from your Dark block (100% green, `#FFFFFF`).
- Checked in Edge on `/` at 1280 × 900: the primary container is `#D5E1DA` with `#2C6A46` in Light and `#2C6A46` with `#D5E1DA` in Dark, as the secondary container was;
  no secondary role is set; the Refresh icon and icon-button background resolve as before.
- Tests written, not run (Run Tests is empty).

## TWEAK96 Rename The Primary Container
[X] Resolved
[ ] Run Tests

Rename these:  
  --md-sys-color-primary-container  
  --md-sys-color-on-primary-container  

to these:  
  --md-color-alternate-control  
  --md-color-on-alternate-control 


### RECOMMENDATION

Rename the pair everywhere it is set or read, with no change of value:
`m3-tokens.css` (both schemes, and the Dark `--icon-button-background` and both `--tab-refresh-icon` that point at it), the sheets that read it, the live tables of `COLOR-CONTRAST.md` (Frozen colours, Required pairs) and `data-model.md`;
the tests follow the names.
Change log entries and `tasks.md` keep the old names, as history.
Naming: `--md-color-*` sits beside Material 3's `--md-sys-color-*` but is not one of its system roles, which suits a pair the site defines for itself;
`tests/color-scheme-contrast.test.ts` reads only `--md-sys-color-*` roles, so its container pair is dropped there and `tests/color-contrast.test.ts` keeps the Required pairs that check it.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 16:57.

- Renamed in `src/public/`: `admin-card-m3.css`, `admin-search-m3.css`, `back-arrow-m3.css`, `line-graph-m3.css`, `m3-tokens.css`, `phone-admin-m3.css`, `phone-card-m3.css`, `pollCard-m3.css`, `who-voted-m3.css`.
- `tests/color-contrast.test.ts`: new test "names the alternate control colours --md-color-alternate-control and --md-color-on-alternate-control, not the primary container" (no sheet, script or page names the old roles; each new one is set once per scheme);
  the role checks use the new names.
- `tests/color-scheme-contrast.test.ts`: the container pair dropped;
  `tests/m3-assets.test.ts`, `admin-search-assets`, `back-arrow-sheet`, `phone-sheets` follow the names.
- `COLOR-CONTRAST.md`: Frozen and Required pairs renamed, Change log entry "the primary container renamed the alternate control";
  `data-model.md` Frozen roles;
  `tasks.md` T114.
- While this ran, the Light pair became `var(--crowdpoll-tan-light)` with `#000000` (your edit, kept): the Light role checks, the `m3-assets` token check and the Frozen row follow it (black on the light tan, 14.10:1), and the Change log entry says so.
- Checked in Edge on `/` at 1280 × 900: Light `#FFCD50` / `#000000`, Dark `#2C6A46` / `#D5E1DA`; `--md-sys-color-primary-container` is unset in both; the Light Refresh icon is black on the 30% green.
- Tests written, not run (Run Tests is empty).

## TWEAK97 CrowdPoll Color Names
[X] Resolved
[ ] Run Tests

To avoid appearing like a Material 3 color, 
change these:  
  --md-sys-color-primary
  --md-sys-color-on-primary

  --md-color-alternate-control
  --md-color-on-alternate-control

to these: 
  --crowdpoll-color-primary
  --crowdpoll-color-on-primary

  --crowdpoll-color-alternate-control
  --crowdpoll-color-on-alternate-control



### RECOMMENDATION

Rename the four everywhere they are set or read, values unchanged:
`m3-tokens.css` (both schemes and the tokens that point at them), every sheet, the SVGs drawn by `pollCard.js` and `index.html` (inline `style="fill:var(...)"`), the live sections of `COLOR-CONTRAST.md` (everything above the Change log), and the current-design docs (`contracts/colors.md`, `quickstart.md`, `data-model.md`, VOTING-CENTER-UI `research.md`);
the tests follow the names.
Change log entries, `tasks.md` and `tweaks.md` keep the old names, as history.
`--md-sys-color-inverse-primary` is a different role and keeps its name.
`tests/color-scheme-contrast.test.ts` reads only `--md-sys-color-*` roles, so its `on-primary`/`primary` and `primary`/`surface` pairs are dropped;
`COLOR-CONTRAST.md`'s Required pairs keep checking `primary` (on the card, the even admin row and the notes).

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 17:02.

- `src/public/`: `add-own-m3.css`, `admin-card-m3.css`, `admin-search-m3.css`, `back-arrow-m3.css`, `back-to-top-m3.css`, `card-shell-m3.css`, `discard-dialog-m3.css`, `empty-tab-line-m3.css`, `footer-m3.css`, `header-tab-bar-m3.css`, `human-check-m3.css`, `index.html`, `legal-m3.css`, `line-graph-m3.css`, `live-idle-prompt-m3.css`, `m3-tokens.css`, `phone-admin-m3.css`, `phone-card-m3.css`, `pollCard-m3.css`, `pollCard.js`, `profile-editor-m3.css`, `single-column-m3.css`, `site-settings-m3.css`, `site.css`, `tab-bar-scroll-arrows-m3.css`, `tabs-modal-m3.css`, `who-voted-m3.css`.
- `tests/color-contrast.test.ts`: the alternate-control test becomes "names the site's own primary and alternate control colours --crowdpoll-color-*, not as Material 3 roles" (no old name in any sheet, script or page; each new name set once per scheme);
  the role checks use the new names.
- `tests/color-scheme-contrast.test.ts`: the two primary pairs dropped;
  `admin-search-assets.test.ts`, `back-arrow-sheet.test.ts`, `back-to-top-sheet.test.ts`, `client-footer.test.ts`, `color-contrast.test.ts`, `m3-assets.test.ts`, `phone-sheets.test.ts`, `poll-card-assets.test.ts` follow the names.
- While this ran, Dark's alternate control became `var(--crowdpoll-tan-light)` with `#000000` (your edit, kept): the Dark role checks and the Frozen row follow it.
- `COLOR-CONTRAST.md`: live sections renamed, Frozen row for Dark, Change log entry "the site's own colours named --crowdpoll-color-*";
  `contracts/colors.md`, `quickstart.md`, `data-model.md`, VOTING-CENTER-UI `research.md` renamed;
  `tasks.md` T115.
- Checked in Edge on `/` at 1280 × 900: in both schemes `--crowdpoll-color-primary` `#2C6A46`, `on-primary` `#FFFFFF`, `alternate-control` `#FFCD50`, `on-alternate-control` `#000000`; `--md-sys-color-primary` is unset;
  `tsc --noEmit` clean.
- Tests written, not run (Run Tests is empty).

## TWEAK98 Admin Result Panel Background
[-] Resolved (accepted as-is)
[ ] Run Tests

Where is the background color of this defined:  
admin-result-panel

### RECOMMENDATION

A question, answered here; nothing is changed.

`.admin-result-panel` (`src/public/admin-search-m3.css` line 468) sets no background of its own, and neither does the `.poll-admin-card` inside it:
it shows the background of its result, the `.admin-result` element that `adminList.js` builds around the row and the panel.
That background comes from three rules, the most specific winning:

1. `.admin-result.admin-result--open` (`admin-search-m3.css` line 335) — an open result, which is when the panel shows:
   `background:var(--crowdpoll-color-alternate-control)` (the light tan `#FFCD50` in both schemes, with your current tokens), text `--crowdpoll-color-on-alternate-control` (black).
2. `.admin-result:nth-child(even)` (line 334) — a closed even row: `var(--md-sys-color-surface-container)` (the 10% green in Light, `#1C211D` in Dark).
3. `.admin-card-list:has(> .admin-result)` (`src/public/admin.css` line 171) — the list's frame behind every odd row: `var(--paper-raised)` (white in Light, `surface-container` in Dark).

So the open panel's colour is set by `--crowdpoll-color-alternate-control` in `m3-tokens.css` (lines 36 and 130), shared with the open row above it, the phone's search toggle (`phone-admin-m3.css`), the tonal buttons, the chips and the Dark icon buttons.
To give the panel a colour of its own, a rule `.admin-result--open .admin-result-panel{ background:… }` would do it without touching those.

Say "accept as is" to close this question, or add a tweak to change the panel's colour.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 17:15.
The question is answered under RECOMMENDATION;
no code, test or artifact changed.

## TWEAK99 One Light Control Colour
[X] Resolved
[ ] Run Tests


Please recommend a way to reduce the number of these variables:  
```css
  --md-sys-color-surface:#FFFFFF;
  --md-sys-color-on-surface:#000000;

  --md-sys-color-on-surface-variant:var(--crowdpoll-green-100-percent);

  --md-sys-color-surface-container-low:var(--crowdpoll-green-10-percent);
  --md-sys-color-surface-container-lowest:#FFFFFF;
  --md-sys-color-surface-container:var(--crowdpoll-green-10-percent);
  --md-sys-color-surface-container-high:var(--crowdpoll-green-5-percent);     
  --md-sys-color-surface-container-highest:var(--crowdpoll-green-20-percent);

  --md-sys-color-inverse-surface:#000000;
  --md-sys-color-inverse-on-surface:var(--crowdpoll-green-10-percent);
  --md-sys-color-inverse-primary:var(--crowdpoll-green-50-percent);
```

Likely all the containers that are #ffffff, 5-percent, 10-percent, and 20-percent could be replaced with a single variable  
that is 10-percent.  
And the text on it could be 100-percent.  

The naming could be crowdpoll-color-light-control. 

### RECOMMENDATION

The five surface containers are the ones to fold.
In Light they are `#FFFFFF` (lowest), 10% (low and container), 5% (high) and 20% (highest); in Dark five greys from `#0A0F0B` to `#313631`.
They fill about 37 rules:
the admin card's status line, panels, sticky edges and dialogs;
the even admin row;
the legal tables;
the live idle prompt;
Who voted;
the phone card;
the poll card's notes;
the profile editor;
the tabs dialog;
the add-your-own row;
and, through tokens, `--search-field-background`, `--poll-notes-background`, `--track`, Dark `--choice-unselected` and Dark `--paper-raised`.

Two of those cannot take the 10% green:
`--track` (a result bar's track must stand 1.5:1 from the card; 10% on white is 1.15:1) and Dark `--choice-unselected` (an unselected row's radio ring needs 3:1 on it).
They would name their shades directly (Light 20%, Dark `#313631`), so nothing about the bars or ballot rows changes.
Dark `--paper-raised` would keep `#1C211D` as its own value.

Options:

- **a** _(recommended, as you describe)_: `--crowdpoll-color-light-control` (Light 10% `#EAF0ED`, Dark `#1C211D`) and `--crowdpoll-color-on-light-control` (Light 100% green, Dark 20% green) replace the five containers;
  each rule that fills with it also sets its text to `on-light-control`.
  - Contrast: Light 100% green on 10% green is 5.58:1, Dark 20% green on `#1C211D` 12.15:1, both above 4.5:1;
    the Required pairs naming `surface-container` and `--poll-notes-background` move to the new pair.
  - Pros: five roles become two, and the tinted areas get one look.
  - Cons:
    - text on those areas turns from black to green (admin rows, notes, tables, dialogs);
    - the white add-your-own row and the 5% search fields and 20% switch tracks take the 10% tint;
    - in Dark, dialogs and panels lose their steps of elevation and rest on the card's own `#1C211D`.
- **b**: as **a**, but text stays `--md-sys-color-on-surface` (black on 10% is 18.19:1; white on `#1C211D` 16.35:1);
  only `--crowdpoll-color-light-control` is added.
  - Pros: five roles become one;
    no text colour changes.
  - Cons: the same background changes as **a**.

Not folded, and why:

- `on-surface` (141 uses) is the site's text colour.
- `on-surface-variant` (59 uses: rings, icons) is the 100% green in Light but 30% in Dark, so it is not the same as `primary`.
- `surface` is used both as a background (menus, the notes editor) and as text on dark fills (the create button, a badge), so folding it means splitting it into `--paper-raised` and `--crowdpoll-color-on-primary`;
  a later tweak can do that.
- `inverse-surface`, `inverse-on-surface` and `inverse-primary` are the matched set for snackbars, tooltips and the cookie banner (15 uses).

Found while checking:
the Required pair `--crowdpoll-color-primary` on `surface-container` (the focus ring on an even admin row) is 2.54:1 in Dark now that Dark `primary` is the 100% green, below its 3:1.
That test fails today, with or without this tweak.

### ACCEPTED RECOMMENDATION

Option a accepted by "tweak a", 2026-11-25 17:30.

- `src/public/m3-tokens.css`: the ten container declarations removed;
  `--crowdpoll-color-light-control` (Light 10% green, Dark `#1C211D`) and `--crowdpoll-color-on-light-control` (Light 100% green, Dark 20% green) added;
  `--search-field-background` and Dark `--poll-notes-background` name it;
  `--track` is the 20% green in Light and `#313631` in Dark, Dark `--choice-unselected` `#313631`, Dark `--paper-raised` `#1C211D`.
- Ten sheets (`add-own-m3.css`, `admin-card-m3.css`, `admin-search-m3.css`, `legal-m3.css`, `live-idle-prompt-m3.css`, `phone-card-m3.css`, `pollCard-m3.css`, `profile-editor-m3.css`, `tabs-modal-m3.css`, `who-voted-m3.css`): each container fill names the new colour, and each rule filled with it sets `color:var(--crowdpoll-color-on-light-control)` (replacing `on-surface` or `on-surface-variant` where it had one);
  the switch track, its disabled tint and the notes link's fading edge take the colour without text.
- `admin-search-m3.css`: an even, closed admin row's row and title, which set their own text colour, follow the fill.
- Tests: new test in `tests/color-contrast.test.ts` "fills the tinted areas with one light control colour, its text on-light-control, and sets no surface container";
  `color-scheme-contrast` drops the four container pairs;
  `admin-search-assets`, `client-poll-notes`, `client-who-voted`, `m3-assets` follow the name.
- `COLOR-CONTRAST.md`: the even-row pairs name the new colours, Change log entry "one light control colour";
  `tasks.md` T116.
- In Dark the card's notes now share the card's `#1C211D` (they were `#181D19`).
- The new test skips the switch track, which carries no text.
- Checked in Edge on `/` at 1280 × 900: light-control `#EAF0ED` / `#1C211D`, on-light-control `#2C6A46` / `#D5E1DA`, `--track` `#D5E1DA` / `#313631`, search fields follow light-control, no surface container set.
- Tests written, not run (Run Tests is empty).

## TWEAK100 Admin Rows In 30 Percent Green
[X] Resolved
[ ] Run Tests



Set the darker alternate rows shown in the screenshot below, to crowdpoll-green-30-percent.  
![alt text](image-29.png)  

And then when the row is opened to the admin card, use the same color as background. 


### RECOMMENDATION

Today (`src/public/admin-search-m3.css`):
an even result is `--crowdpoll-color-light-control` (Light 10% green, Dark `#1C211D`) with `on-light-control` text (Light 100% green, Dark 20% green);
an open result, odd or even, is `--crowdpoll-color-alternate-control` (the light tan) with black text, and its admin card sits on that.

On the 30% green (`#C0D2C8`) the 100% green text is 4.08:1, below 4.5:1, so the rows' text must be black (13.29:1), as in your screenshot;
the focus ring (100% green) is 4.08:1, above its 3:1.
The 30% green stands 1.58:1 from the white list, so the rows read clearly.
The admin card inside an open result keeps its own fills (light-control panels, tan buttons, green switches) on the 30% green.

The tweak names a Light shade;
in Dark the 30% green would be a bright band on the near-black list (10.35:1 from it), with black text.
Two new tokens in `m3-tokens.css`, `--admin-row-alternate` and `--on-admin-row-alternate`, would carry the even and open rows' colours per scheme, so the light-control and alternate-control colours stay as they are everywhere else.

Options:

- **a** _(recommended)_: Light only.
  Even rows and open rows are the 30% green with black text;
  Dark keeps today's even rows (`#1C211D`, 20% green text) and open rows (the light tan, black text).
  - Pros: Dark keeps its quiet rows;
    Light gets the look in the screenshot.
  - Cons: the open row's colour differs between the schemes (green in Light, tan in Dark).
- **b**: both schemes, the 30% green with black text.
  - Pros: one look in both schemes.
  - Cons: in Dark, every other row and each open admin card is a light green block on a near-black page.

Either way: the Required pairs for the even row's text and focus ring name the new tokens, a test checks the rules and ratios, `COLOR-CONTRAST.md` gets a Change log entry, `tasks.md` T117.

### ACCEPTED RECOMMENDATION

Option b accepted by "accept b", 2026-11-25 17:37.

- `src/public/m3-tokens.css`: `--admin-row-alternate` (`var(--crowdpoll-green-30-percent)`) and `--on-admin-row-alternate` (`#000000`) in both schemes.
- `src/public/admin-search-m3.css`:
  - `.admin-result:nth-child(even)` and `.admin-result.admin-result--open` use the pair (they were the light control colour and the light tan);
  - the open row and the row and title of an even or open result take `--on-admin-row-alternate`;
  - new rule `:root[data-theme="dark"] :is(.admin-result:nth-child(even), .admin-result.admin-result--open)` re-declares the Light text and surface colours inside those rows (`on-surface`, `on-surface-variant`, `outline-variant` as the 50% green, `--ink`, `--muted`, `--line`, `--paper-raised`, the light control pair, `color-scheme:light`), so in Dark the admin card in an open row reads as it does in Light instead of white text on the 30% green.
- `tests/admin-search-assets.test.ts`: the striped and open rows expect the pair, and the Dark re-declaration;
  `tests/color-contrast.test.ts`: new test "draws every other admin result, and an open one, in the 30% green with black text in both schemes".
- `COLOR-CONTRAST.md`: new Required pair `--on-admin-row-alternate` on `--admin-row-alternate` 4.5;
  the focus-ring pair names `--admin-row-alternate`;
  Change log entry "the admin rows in the 30% green";
  `tasks.md` T117.
- Checked in Edge on `/` at 1280 × 900 with the admin sheets and three sample results added to the page (headless Edge is not signed in to `/admin`): in both schemes the even and open rows are `rgb(192, 210, 200)` with black title text, the card inside the open row is white with black text and its status line the 10% green with 100% green text;
  in Dark an odd row keeps white text on the dark list.
- Tests written, not run (Run Tests is empty).

## TWEAK101 Retire Inverse Primary
[X] Resolved
[ ] Run Tests

We want to try eliminting  
md-sys-color-inverse-primary

and instead use  
crowdpoll-color-alternate-control  

it will affect the 
hourglass
cookie banner button.

### RECOMMENDATION

`--md-sys-color-inverse-primary` has two uses, both drawn on `--md-sys-color-inverse-surface`:
the cookie banner's "I Understand" text (`header-tab-bar-m3.css`) and the snackbar hourglass's sand (`snackbar-m3.css`).
Today it is the 50% green in Light (9.44:1 on the black banner) and the 100% green in Dark (4.79:1 on the 20% green banner).

`--crowdpoll-color-alternate-control` is the light tan `#FFCD50` in both schemes:
on Light's black banner it is 14.10:1;
on Dark's 20% green banner it is **1.11:1**, so in Dark the button's text and the hourglass would all but vanish.

Options:

- **a** _(recommended)_: retire the role; both uses name `--crowdpoll-color-alternate-control`, and in Dark a rule each (`:root[data-theme="dark"] #cookie-banner button` and `:root[data-theme="dark"] .m3-snackbar-hourglass .hourglass-part`) names `--crowdpoll-color-primary`, the 100% green they are today.
  - Pros: the role goes;
    Light gets the tan (14.10:1), Dark keeps today's look (4.79:1).
  - Cons: two Dark-only rules instead of one per-scheme token.
- **b**: retire the role and use the tan in both schemes, making Dark's inverse surfaces like Light's:
  `--md-sys-color-inverse-surface` black and `--md-sys-color-inverse-on-surface` the 10% green in Dark too.
  - Pros: no Dark-only rules;
    the tan reads 14.10:1 in both.
  - Cons: in Dark the cookie banner, snackbars, tooltips, the card shell's notice and the phone card's inverse bar turn from light green to black on a near-black page, where they stand out much less.

Either way: the Frozen row for `inverse-primary` goes from `COLOR-CONTRAST.md`, a Required pair checks the button text on `inverse-surface` in both schemes, the tests that name the role follow, Change log, `tasks.md` T118.

### ACCEPTED RECOMMENDATION

Option a accepted by "tweak a", 2026-11-25 17:53.

- `src/public/m3-tokens.css`: `--md-sys-color-inverse-primary` removed from both schemes.
- `src/public/header-tab-bar-m3.css`: `#cookie-banner button` names `--crowdpoll-color-alternate-control`;
  new rule `:root[data-theme="dark"] #cookie-banner button{ color:var(--crowdpoll-color-primary); }`.
- `src/public/snackbar-m3.css`: the hourglass sand names `--crowdpoll-color-alternate-control`;
  new rule `:root[data-theme="dark"] .m3-snackbar-hourglass .hourglass-part{ fill:var(--crowdpoll-color-primary); }`.
- `tests/color-contrast.test.ts`: new test "draws the cookie banner's button and the snackbar's sand in the light tan, the 100% green in Dark" (and nothing names the old role);
  the role checks drop it.
  `tests/m3-assets.test.ts`: the hourglass expects the tan.
- `COLOR-CONTRAST.md`: Frozen row removed;
  Required pairs for the button text, tan on `inverse-surface` in Light and 100% green on it in Dark;
  Change log entry "inverse-primary retired".
  `data-model.md` notes the retirement;
  `tasks.md` T118.
- Checked in Edge on `/` at 1280 × 900: the "I Understand" text is `rgb(255, 205, 80)` on the black banner in Light and `rgb(44, 106, 70)` on the 20% green banner in Dark;
  `--md-sys-color-inverse-primary` is unset.
- Tests written, not run (Run Tests is empty).

## TWEAK102 Always Show The Cookie Banner
[X] Resolved
[ ] Run Tests
Please, temporarily, make the cookie banner appear always so that I can easily view it in both Light and Dark themes.

### RECOMMENDATION

In `src/public/app.js`, `renderCookieBanner` returns early once `localStorage` holds `cookieBannerAcknowledged`;
comment that line out, with a TEMPORARY note, so the banner shows on every page load in both schemes.
"I Understand" still hides it until the next load.
No test changes: this is to be undone, and `tasks.md` keeps an open task (T119) so it is not shipped.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 18:00.

- `src/public/app.js`: the `cookieBannerAcknowledged` check is commented out under a "TEMPORARY" comment.
- `tasks.md`: T119 left open, to restore the check before release.
- To undo: delete the TEMPORARY comment and uncomment the `if (localStorage.getItem("cookieBannerAcknowledged") === "1") return;` line.
- No test reads `cookieBannerAcknowledged`, so no suite depends on the check; tests not run (Run Tests is empty).

## TWEAK103 Cookie Banner In Black And White
[X] Resolved
[ ] Run Tests


In Light:  
![alt text](image-30.png)  
too difficult to see the "Cookie Use" link. 
for all except "I Understand":  
  --md-sys-color-inverse-surface:#000000;
  --md-sys-color-inverse-on-surface:#ffffff;
  
and make all the text larger above 640px viewport,  
use  md-sys-typescale-body-large  


In Dark:  
![alt text](image-31.png)  
Same thing.  
for all except "I Understand":    
  --md-sys-color-inverse-surface:#ffffff;
  --md-sys-color-inverse-on-surface:#000000;
  
and make all the text larger above 640px viewport,  
use  md-sys-typescale-body-large  


On 640px and less, the font-size is fine,  
but make the color changes as above.  


### RECOMMENDATION

Give the cookie banner a pair of its own rather than change `--md-sys-color-inverse-surface` and `--md-sys-color-inverse-on-surface`, which the snackbars, tooltips, the card shell's notice and the phone card's bar also use:
`--cookie-banner-background` and `--on-cookie-banner` in `m3-tokens.css`, black and white in Light, white and black in Dark, with the values you give.
The banner's text and its Cookie Use link (which had no colour of its own, so showed the browser's purple) take `--on-cookie-banner`;
"I Understand" keeps the light tan in Light (14.10:1 on black) and the 100% green in Dark (6.45:1 on white).
Above 640px the text, the link and the button are Body Large;
at 640px and below the sizes stay as they are.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 18:24.

- `src/public/m3-tokens.css`: `--cookie-banner-background` and `--on-cookie-banner` in both schemes.
- `src/public/header-tab-bar-m3.css`: `#cookie-banner` uses the pair;
  new `#cookie-banner a{ color:var(--on-cookie-banner); }`;
  `@media (min-width:641px)` sets the banner and its button to Body Large (size, line height, tracking), placed after the button's own rule so it takes;
  the Dark button comment names the white banner.
- `tests/color-contrast.test.ts`: new test "draws the cookie banner black with white text in Light, white with black text in Dark, Body Large above 640px".
- `COLOR-CONTRAST.md`: Required pair `--on-cookie-banner` on `--cookie-banner-background` (21:1, both);
  the two button pairs name `--cookie-banner-background`;
  Change log entry "the cookie banner in black and white";
  `tasks.md` T120.
- Checked in Edge on `/`: at 1280 × 900 Light is white text and link on black, the button `rgb(255, 205, 80)`, Dark black text and link on white, the button `rgb(44, 106, 70)`, all 16px (Body Large);
  at 600 × 900 the same colours at the phone's existing 18px.
- Tests written, not run (Run Tests is empty).

## TWEAK104 Inverse Primary Already Removed
[X] Resolved
[ ] Run Tests

Remove color-inverse-primary from both Light and Dark schemes in `m3-tokens.css`.

### RECOMMENDATION

Nothing left to do: TWEAK101 already removed `--md-sys-color-inverse-primary` from both schemes of `src/public/m3-tokens.css`.
A search finds it nowhere in `src/`, and `tests/color-contrast.test.ts` checks that no sheet, script or page names it.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 18:25.

- No file changed;
  the removal is TWEAK101's (T118).

## TWEAK105 I Understand Colour And Underline
[X] Resolved
[ ] Run Tests

Where is the color of the "I Understand" link on the cookie banner specified?  

Also, I would like to have it underlines, just as the "Cookie Use" link is. 

### RECOMMENDATION

Where its colour is set ("I Understand" is a `<button>` styled as text, built in `src/public/app.js`):

1. `src/public/header-tab-bar-m3.css`, `#cookie-banner button{ … color:var(--crowdpoll-color-alternate-control); … }` (line 395): the light tan in Light;
2. the same sheet, `:root[data-theme="dark"] #cookie-banner button{ color:var(--crowdpoll-color-primary); }` (line 402): the 100% green in Dark;
3. the values themselves in `src/public/m3-tokens.css`: `--crowdpoll-color-alternate-control` (lines 36 and 130, `var(--crowdpoll-tan-light)`) and `--crowdpoll-color-primary` (the 100% green);
4. the legacy `site.css` `#cookie-banner button` (`color:var(--ink)` on a white fill) is overridden by rule 1.

For the underline: add `text-decoration:underline` to rule 1, so it is underlined in both schemes and at every width, as the Cookie Use link is (the browser's link underline).

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 18:29.

- `src/public/header-tab-bar-m3.css`: `#cookie-banner button` has `text-decoration:underline`.
- `tests/color-contrast.test.ts`: the cookie banner test expects it.
- `tasks.md` T121.
- Checked in Edge on `/` at 1280 × 900: "I Understand" is underlined, `rgb(255, 205, 80)` in Light and `rgb(44, 106, 70)` in Dark.
- Tests written, not run (Run Tests is empty).

## TWEAK106 Replace Ink With On Surface
[X] Resolved
[ ] Run Tests

Where is --ink used.  
Can it simply be replaced with --md-sys-color-on-surface?

### RECOMMENDATION

**Where `--ink` is set:**

- `src/public/m3-tokens.css` lines 65 (Light) and 152 (Dark): `--ink:var(--md-sys-color-on-surface);`, the values that win on every page;
- the legacy palettes `site.css` (line 14), `tabs.css` (line 9) and `pollCard.css` (line 13): `--ink:#1E2422`, shadowed by those two lines;
- `admin-search-m3.css` line 348: `--ink:#000000`, inside the Dark re-declaration for striped and open admin rows (TWEAK100).

**Where it is read** (31 uses, all `color`, `background` or `border-color` for body text or a dark fill):

- `site.css` 11 (header links on hover, search buttons, avatar menu, the old cookie banner fill, bookmark pressed);
- `pollCard.css` 9 (card text, vote rows, the Create New Poll fill);
- `admin.css` 5 (admin page buttons and text);
- `tabs.css` 3;
- `styles.css` 1 (the body text);
- `pollCard-m3.css` 2, as the fallback of a result's percentage (`var(--bar-ink, var(--ink))`).

**Can it simply be replaced?** Yes.
Every page that loads a legacy sheet also loads `m3-tokens.css`, whose alias blocks set `--ink` to `--md-sys-color-on-surface` in both schemes, and no script reads `--ink`;
so each `var(--ink)` already computes to `on-surface`, and naming it directly changes nothing on screen.

The change would be:
- every `var(--ink)` becomes `var(--md-sys-color-on-surface)` (31 places in six sheets);
- the five `--ink` declarations are removed (the two aliases, the three legacy `#1E2422`);
- in `admin-search-m3.css` the Dark re-declaration drops its `--ink` line, since `on-surface` is re-declared beside it;
- `COLOR-CONTRAST.md`'s three Required pairs that name `--ink` (vote row label, text on the page, text on a card) name `on-surface`, and its Change log gets an entry;
- a test that no sheet sets or reads `--ink`;
- `tasks.md` T122.

Say "Tweak" to make the change, or "accept as is" to keep `--ink`.

### ACCEPTED RECOMMENDATION

Accepted by "tweak", 2026-11-25 18:37.

- 31 `var(--ink)` uses now name `var(--md-sys-color-on-surface)`, and the six `--ink` declarations are removed, in `admin-search-m3.css`, `admin.css`, `m3-tokens.css`, `pollCard-m3.css`, `pollCard.css`, `site.css`, `styles.css`, `tabs.css`.
- `tests/color-contrast.test.ts`: new test "names the text colour --md-sys-color-on-surface everywhere: no sheet sets or reads --ink";
  `tests/poll-card-assets.test.ts`: a test title no longer names `--ink`.
- Three comments that named `--ink` (`styles.css`, `admin-card-m3.css`, `card-shell-m3.css`) say `on-surface`.
- Checked in Edge on `/` at 1280 × 900: body text is `rgb(0, 0, 0)` in Light and `rgb(255, 255, 255)` in Dark, as before;
  `--ink` is unset.
- `COLOR-CONTRAST.md`: the three Required pairs name `on-surface`;
  Change log entry "--ink replaced by on-surface";
  `tasks.md` T122.
- Tests written, not run (Run Tests is empty).

## TWEAK107 Paper Raised Versus Paper
[-] Resolved (accepted as-is)
[ ] Run Tests

Can 
--paper-raised 
be eliminated and use 
--paper? 

What is the intended use of it?

### RECOMMENDATION

**Intended use.**
`--paper` is the page: the background behind everything (23 uses).
`--paper-raised` is anything that sits on the page as a surface of its own (18 uses):
a poll card and the card shell, the `/admin` list frame and search panel, menus and dropdowns, the maximized graph panel, the wizard's step circles (the card's fill over the joining line), and a few hover fills in the older sheets.

**Values today.**
Light: both white (`#FFFFFF`), so in Light they are already the same; the page's green glows set a card apart.
Dark: the page `#0A0E0B`, a card `#1C211D` (1.19:1), and a Required pair (`--paper-raised` on `--paper`, 1.1:1, Dark only) keeps a card a different tone from the page.
Inside the striped and open `/admin` rows, Dark re-declares `--paper-raised` as white (TWEAK100).

**Can it be eliminated?**
Yes, but only by giving up that difference in Dark: every card, menu and panel would be `#0A0E0B` like the page and stand out only by its border (`--line`, 2.41:1 on the page) and its shadow, which shows little on near-black.

Options:

- **a** _(recommended)_: keep `--paper-raised`;
  it is the one token that lifts cards off the page in Dark.
- **b**: eliminate it: every `var(--paper-raised)` names `var(--paper)`, its five declarations go (the two aliases, three legacy palettes), the Dark admin-row re-declaration sets `--paper` instead, and the Dark-only Required pair is dropped.
  - Pros: one surface token fewer;
    no change in Light.
  - Cons: in Dark, cards, menus and panels become the page's colour, marked only by their borders.

Say "accept as is" to keep it (option a), or "tweak b" to eliminate it.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-25 18:49.
`--paper-raised` stays (option a);
no code, test or artifact changed.

## TWEAK108 A Lighter Dark Card
[X] Resolved
[ ] Run Tests

As a followup to previous tweak,  
In Dark mode, I would like paper-raised to be lighter:  
#344534

### RECOMMENDATION

Set Dark `--paper-raised` to `#344534` (it read `#1c211d2d`, a translucent `#1C211D`, when this started).
On it: text 10.26:1, secondary text and rings 6.49:1, a vote row's edge 3.10:1, and 1.89:1 from the page, all inside their Required pairs.
Two Dark pairs would break, so their colours move with it:
- `--line` `#4A524B` is 1.27:1 on the new card, below 1.5;
  `#545F55` is 1.54:1 on the card and 2.91:1 on the page, inside 1.5 to under 3 on both;
- `--card-lift-edge` `#2178F5` is 2.48:1, below 3;
  Dark `#4A90FF` is 3.29:1 (Light keeps `#2178F5`).
`pollCard.js` derives the Dark bar fills, tracks and graph lines against `RESULTS_DARK_SURFACE`, which must follow the card.
Already failing and not fixed here: the focus ring and green icons (100% green) on a Dark card, 2.54:1 before and 1.59:1 now, against 3:1.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 18:54.

- `src/public/m3-tokens.css` (Dark): `--paper-raised:#344534`, `--line:#545F55`, `--card-lift-edge:#4A90FF`.
- `src/public/pollCard.js`: `RESULTS_DARK_SURFACE = '#344534'`.
- `tests/color-contrast.test.ts`: new test "lifts a Dark card to #344534, with the border, lift edge and result surface that go with it" (and that `RESULTS_DARK_SURFACE` equals Dark `--paper-raised`);
  `tests/client-bar-colours.test.ts` and `tests/client-line-colors.test.ts` measure Dark against `#344534`.
- `COLOR-CONTRAST.md`: Result colours names the new Dark card;
  Change log entry "a lighter Dark card";
  `tasks.md` T123.
- Checked in Edge on `/` at 1280 × 900, Dark: a card is `rgb(52, 69, 52)` with a `rgb(84, 95, 85)` border.
- Tests written, not run (Run Tests is empty).

## TWEAK109 Refresh Button As A Light Control
[X] Resolved
[ ] Run Tests

Can these:  
--tab-refresh-background:var(--icon-button-background);             /* Tab Bar: Refresh button */
--tab-refresh-icon:var(--crowdpoll-color-on-alternate-control);      /* Tab Bar: Refresh icon */  

be replace with these:  
--crowdpoll-color-light-control:var(--crowdpoll-green-10-percent);   /* tinted areas: panels, dialogs, even rows, fields */
--crowdpoll-color-on-light-control:var(--crowdpoll-green-100-percent); /* text on them */


In Dark mode, 
We don't want them to the be alternate-control color,  
but the light-control color.  
And we want to avoid having a separate rule for the refresh icon.  


### RECOMMENDATION

Yes.
Remove `--tab-refresh-background` and `--tab-refresh-icon` from both schemes, and have the Refresh button's one rule (`.tab-bar-wrap .tab-refresh--icon` in `header-tab-bar-m3.css`) name `--crowdpoll-color-light-control` and `--crowdpoll-color-on-light-control` directly, so there is no Refresh-specific token or Dark rule.
Light: the 10% green with the 100% green glyph (5.58:1; it was the 30% green with black).
Dark: `#1C211D` with the 20% green glyph (12.15:1; it was the light tan with black).
The button's fill is 1.15:1 on Light's white Tab Bar and 1.19:1 on Dark's `#0A0E0B` one, so the glyph marks it, as for the other Tab Bar icons.
The back arrow and the phone vote bar keep `--icon-button-background`.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 19:08.

- `src/public/m3-tokens.css`: the four Refresh token declarations removed.
- `src/public/header-tab-bar-m3.css`: the Refresh button names the light control pair.
- `tests/m3-assets.test.ts`: the Tab Bar levers drop the two tokens and expect the light control pair in the sheet;
  `tests/color-contrast.test.ts`: new test "draws the Tab Bar's Refresh button as a light control in both schemes, with no tokens of its own".
- `COLOR-CONTRAST.md`: Technique 8 and the icon-button pair's note follow;
  Change log entry "the Refresh button as a light control";
  `tasks.md` T124.
- Checked in Edge on `/` at 1280 × 900 with an enabled Refresh button added to the Tab Bar (signed out, the real one is disabled): Light `rgb(234, 240, 237)` with `rgb(44, 106, 70)`, Dark `rgb(28, 33, 29)` with `rgb(213, 225, 218)`.
- Tests written, not run (Run Tests is empty).

## TWEAK110 CrowdPoll Color Control
[X] Resolved
[ ] Run Tests

change these:  
  --crowdpoll-color-primary
  --crowdpoll-color-on-primary

to these: 
  --crowdpoll-color-control
  --crowdpoll-color-on-control

### RECOMMENDATION

Rename the pair everywhere it is set or read, values unchanged, as TWEAK97 did for the earlier names:
`m3-tokens.css`, every sheet, the SVGs drawn by `pollCard.js` and `index.html`, the live sections of `COLOR-CONTRAST.md` and the current-design docs (`contracts/colors.md`, `quickstart.md`, `data-model.md`, VOTING-CENTER-UI `research.md`);
the tests follow, and the naming test also checks the old names are gone.
Change log entries, `tasks.md` and `tweaks.md` keep the old names, as history.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 19:11.

- Renamed in 28 files under `src/public/`.
- Tests following the names: `admin-search-assets.test.ts`, `back-arrow-sheet.test.ts`, `back-to-top-sheet.test.ts`, `client-footer.test.ts`, `color-contrast.test.ts`, `m3-assets.test.ts`, `phone-sheets.test.ts`, `poll-card-assets.test.ts`;
  `color-contrast` also checks that no sheet, script or page names `--crowdpoll-color-primary` or `--crowdpoll-color-on-primary`.
- `COLOR-CONTRAST.md`: live sections renamed, Change log entry "--crowdpoll-color-control";
  the four design docs renamed;
  `tasks.md` T125.
- Tests written, not run (Run Tests is empty).

## TWEAK111 Icon Buttons As Light Controls
[X] Resolved
[ ] Run Tests

Can this:  
  --icon-button-background:var(--crowdpoll-green-30-percent);                                   /* filled icon buttons: Refresh, back arrow, phone vote bar */

be replaced with:  
  --crowdpoll-color-light-control:var(--crowdpoll-green-10-percent);   /* tinted areas: panels, dialogs, even rows, fields */
  --crowdpoll-color-on-light-control:var(--crowdpoll-green-100-percent); /* text on them */

### RECOMMENDATION

Yes.
Since TWEAK109, `--icon-button-background` fills only the back arrow (`back-arrow-m3.css`) and the phone vote bar's icon buttons (`phone-card-m3.css`), each with its glyph in `--crowdpoll-color-on-alternate-control`.
Remove the token from both schemes and have both rules name `--crowdpoll-color-light-control` with `--crowdpoll-color-on-light-control`, as Refresh does, so all three filled icon buttons match.
Light: the 10% green with the 100% green glyph (5.58:1; it was the 30% green with black).
Dark: `#1C211D` with the 20% green glyph (12.15:1; it was the light tan with black).
The Required pair for the glyph on `--icon-button-background` folds into the existing light control pair.
The phone vote bar's Back button keeps the control colour.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 19:18.

- `src/public/m3-tokens.css`: both `--icon-button-background` declarations removed.
- `src/public/back-arrow-m3.css`, `src/public/phone-card-m3.css`: the light control pair.
- `tests/back-arrow-sheet.test.ts`, `tests/m3-assets.test.ts` and `tests/color-contrast.test.ts` expect the pair and no `--icon-button-background`.
- `COLOR-CONTRAST.md`: Technique 8, the Required pairs (one row removed, the light control row's note extended);
  Change log entry "the icon buttons as light controls";
  `tasks.md` T126.
- Checked in Edge on `/` at 1280 × 900 with a back arrow added: Light `rgb(234, 240, 237)` with `rgb(44, 106, 70)`, Dark `rgb(28, 33, 29)` with `rgb(213, 225, 218)`.
- Tests written, not run (Run Tests is empty).

## TWEAK112 Header Background Token
[X] Resolved
[ ] Run Tests

Can this be removed:  
  --header-background:var(--header-paper); 

### RECOMMENDATION

**Not on its own.**
`--header-background` is what the fixed header is painted with: `header-fixed-m3.css` line 12 uses it for `#site-header`'s `background` and for the `border-image` that carries the fill to the full window width.
Light sets it to `var(--header-paper)` (`#ffffff`), Dark to `var(--paper)` (`#0A0E0B`).
Removing only the Light line leaves the token unset in Light, so the header has no fill: the page and the cards scrolling under the fixed header would show through it.
The two contrast rules for the header's text and link (`COLOR-CONTRAST.md` lines 53 and 54) also name it.

Options:

- **a** _(recommended)_: keep it as it is;
  it is one line per scheme, and it is the header's colour lever.
- **b**: remove `--header-background` from both schemes and paint the header with `--header-paper` directly:
  Dark sets `--header-paper:var(--paper)` instead, so one token names the header's colour in both schemes, as Light's Tab Bar already uses it;
  `header-fixed-m3.css`, the two Required pairs, Technique 8 and 9 in `COLOR-CONTRAST.md` and the tests follow.
  No colour changes.
  - Pros: one header token fewer.
  - Cons: `--header-paper` then stands for the header in both schemes; Dark's Tab Bar keeps `--paper`.
- **c**: remove only the Light line, leaving the Light header without a fill (not recommended).

Also noticed, not changed: `--header-paper-raised:#000000` (line 107) is set but nothing reads it, and the Light block sets the Tab Bar's five tokens twice (lines 81–85 and 87–91; the second set wins).

Say "accept as is" to keep it (option a), or "tweak b" or "tweak c".

### ACCEPTED RECOMMENDATION

Accepted by "tweak b", 2026-11-25 19:25.

- `src/public/m3-tokens.css`: `--header-background` removed from both schemes;
  Dark sets `--header-paper:var(--paper)`.
- `src/public/header-fixed-m3.css`: `#site-header` is painted with `--header-paper`.
- `tests/header-fixed-sheet.test.ts` and `tests/m3-assets.test.ts` follow;
  `tests/color-contrast.test.ts`: new test "paints the header with --header-paper in both schemes: no --header-background".
- `COLOR-CONTRAST.md`: the two header Required pairs and Techniques 8 and 9 name `--header-paper`;
  Change log entry "the header painted with --header-paper";
  `tasks.md` T127.
- Checked in Edge on `/` at 1280 × 900: the header is `rgb(255, 255, 255)` in Light and `rgb(10, 14, 11)` in Dark, as before.
- Not changed: the unused `--header-paper-raised` and the Light block's doubled Tab Bar tokens.
- Tests written, not run (Run Tests is empty).

## TWEAK113 Restore The Cookie Banner Check
[X] Resolved
[ ] Run Tests

Remove the the Cookie Banner always on.

### RECOMMENDATION

Undo TWEAK102: restore the line `renderCookieBanner` in `src/public/app.js` had commented out, `if (localStorage.getItem("cookieBannerAcknowledged") === "1") return;`, and drop the TEMPORARY comment, so the banner again shows only until "I Understand" is clicked.
The line matches the committed `app.js` exactly.
No test or document named the temporary behaviour; `tasks.md` T119 is checked off.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 19:35.

- `src/public/app.js`: the acknowledgement check restored, the TEMPORARY comment removed.
- `tasks.md`: T119 checked off;
  T128 added.
- No test changed: none reads the temporary behaviour.
- Tests not run (Run Tests is empty).

## TWEAK114 Tab Bar Labels In Body Large
[X] Resolved
[ ] Run Tests

Between 641 and 900px viewport  
Chaange the Tab Bar font from:   
--md-sys-typescale-label-small 

To:  
--md-sys-typescale-body-large-size

### RECOMMENDATION

The Tab Bar's labels up to 900 px come from one block in `single-column-m3.css`: `#tabBar .tab` and `#tabBar .tab-more` (the More button) take Label Small, which phones (640 px and below) enlarge to 15 px.
Add, inside that block, `@media (min-width:641px){ #tabBar .tab, #tabBar .tab-more{ font-size:var(--md-sys-typescale-body-large-size); line-height:var(--md-sys-typescale-body-large-line-height); } }`, so between 641 and 900 px the labels are 16 px on 24 px, and phones keep Label Small.
The weight stays 500 like the other tab labels;
the More button follows the tabs so the row stays even.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 19:41.

- `src/public/single-column-m3.css`: the Body Large rule above, in the 900 px block.
- `tests/single-column-sheets.test.ts`: new test "sets the tab labels in Body Large between 641 and 900 px, and leaves phones on Label Small".
- `tasks.md` T129.
- Checked in Edge on `/`: a tab label is 16 px on 24 px at 800 and 641 px wide, 15 px on 18 px at 640, and 14 px on 20 px at 1000 (unchanged).
- Tests written, not run (Run Tests is empty).

## TWEAK115 Tab Bar Labels On One Line
[X] Resolved
[ ] Run Tests

From 641-900px, the Tab Bar labels should not wrap,   

![alt text](image-32.png)

### RECOMMENDATION

Up to 900 px, each tab is `width:min-content` with `white-space:normal` (`single-column-m3.css`), so a two-word label such as "Your Polls" or "Shared With You" wraps to its longest word, as the screenshot at 675 px shows.
Add `white-space:nowrap` to TWEAK114's 641 px and wider rule, so between 641 and 900 px every label stays on one line;
the bar already scrolls sideways, with its fade and scroll arrows, when the tabs are wider than the window.
Phones (640 px and below) keep the wrapped labels.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 21:13.

- `src/public/single-column-m3.css`: `white-space:nowrap` in the 641 px and wider Tab Bar rule;
  its comment says so.
- `tests/single-column-sheets.test.ts`: TWEAK114's test expects the rule with `white-space:nowrap`, and its title says "on one line".
- `tasks.md` T130.
- Checked in Edge on `/` (signed out): at 675 and 900 px every tab is 48 px tall, one line;
  at 640 px the labels still wrap (64 px).
- Tests written, not run (Run Tests is empty).

## TWEAK116 Avatar Menu Above The Footer
[X] Resolved
[ ] Run Tests

When there are no Poll Cards on the page,  
the Avatar menu is under the footer.

![alt text](image-33.png)

### RECOMMENDATION

The fixed header (z-index 41), and with it the avatar menu, is inside `.page`, which `tabs.css` positions at z-index 1;
so the header's 41 only counts inside `.page`.
The footer is appended to `<body>` after `.page`, also at z-index 1 (`footer-m3.css`), and so is drawn over everything in `.page`, the avatar menu included, wherever they overlap: on a short page such as an empty Following tab, the menu drops onto the footer.
The same happens when a long page scrolls its footer up under the fixed header.
Set the footer to z-index 0: it is still drawn above the page glows (`.page-decor`, z-index 0, earlier in the page), so their colours never tint it, and now below `.page`, so the header, the Tab Bar and their menus cover it.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 21:19.

- `src/public/footer-m3.css`: `.site-footer` z-index 1 → 0;
  its comment explains the order.
- `tests/client-footer.test.ts`: the stacking test expects z-index 0 and `.page` at z-index 1, retitled "is drawn above the page glows, so they never tint it, and below the page, so the header and its menus cover it".
- `tasks.md` T131.
- Checked in Edge on `/` at 1140 × 600 with the footer scrolled into view: a box hung from the header over the footer is the element hit at that point (the footer was on top before).
- Tests written, not run (Run Tests is empty).

## TWEAK117 How Inactive Tabs Are Coloured
[X] Resolved
[ ] Run Tests

Expalin how the color of the non-active tabs in the Tab Bar are colored  
based on  
--tab-text:var(--crowdpoll-green-100-percent);                          /* Tab Bar: other tabs */

Especially in Dark mode.

![alt text](image-35.png)

### RECOMMENDATION

**How an inactive tab is coloured.**

- **Label:** `.tab-bar .tab` sets `color:var(--tab-text)` (`header-tab-bar-m3.css` line 44);
  the open tab overrides it with `--tab-active-text`.
- **Icon:** each icon is a filled circle with its glyph cut out.
  The circle's source colour `#8093A7` is replaced by `currentColor`, so it takes the label's `--tab-text`;
  the glyph's `#E8EDF2` is replaced by `--tab-bar-background`, so it reads as a hole showing the bar (lines 104–110).
- **Hover:** no fill (line 54 overrides `tabs.css`'s `--paper-raised` hover fill), so the colours do not change.
- **Disabled** (signed out): the label and circle are `on-surface` at 38%, whatever `--tab-text` is.
- **Behind it:** `--tab-bar-background` (`--header-paper`) with the header's glows over it.

**Values now** (as set by hand in `m3-tokens.css`):

- Dark (line 172): `--tab-text` is the 100% green `#2C6A46` on `--header-paper` = `--paper` `#0A0E0B`: **3.01:1**.
  That is why the screenshot's inactive tabs look dim: a dark green on near-black, the circle and label alike, with the glyph cut in near-black.
- Light (line 87): `--tab-text` is the 50% green `#96B5A3` on white: **2.23:1**.
- Both are below the Required pair `--tab-text` on `--tab-bar-background`, 4.5:1 in both schemes (`COLOR-CONTRAST.md` line 50), so `tests/color-contrast.test.ts` will fail on it.

Shades of the green on each bar: 100% 3.01 (Dark) / 6.45 (Light);
90% 3.80 / 5.12;
80% 4.75 / 4.09;
70% 5.88 / 3.31;
50% 8.73 / 2.23.
No single shade passes 4.5:1 on both bars, so each scheme needs its own.

Options:

- **a** _(recommended)_: swap the two: Dark `--tab-text` the 50% green (8.73:1), Light the 100% green (6.45:1).
  Both pass, and Dark's inactive tabs read as a light green on near-black.
- **b**: keep the two shades as set and change the Required pair to 3:1 (Dark passes at 3.01:1, Light still fails at 2.23:1).
- **c**: keep them as they are and accept the failing pair.

Say "tweak a", "tweak b", or "accept as is" (c).

### ACCEPTED RECOMMENDATION

Accepted by "tweak a", 2026-11-25 22:03.

- `src/public/m3-tokens.css`: Light `--tab-text:var(--crowdpoll-green-100-percent)` (6.45:1), Dark `--tab-text:var(--crowdpoll-green-50-percent)` (8.73:1).
- `tests/color-contrast.test.ts`: new test "colours an inactive tab the 100% green in Light and the 50% green in Dark, 4.5:1 on its Tab Bar".
- `tests/m3-assets.test.ts`: the header and Tab Bar levers test now expects the values set by hand in `m3-tokens.css` (dividers, open tab and indicator per scheme, Dark Tab Bar on `--header-paper`) and the new `--tab-text`.
- `COLOR-CONTRAST.md` Change log entry "inactive tabs, per scheme";
  `tasks.md` T132.
- Checked in Edge on `/` at 1280 × 900 (an inactive tab made enabled): its label is `rgb(44, 106, 70)` in Light and `rgb(150, 181, 163)` in Dark.
- Tests written, not run (Run Tests is empty).

## TWEAK118 Stacked Tabs Without More
[X] Resolved
[ ] Run Tests

For 641-9900px viewport widths, 
on the Tab Bar:  

1. render the tab text under the icon
2. make the icons 20X20
3. remove the "More" icon (since the hamburger menu is beneath it)

![alt text](image-36.png)

### RECOMMENDATION

Read "641-9900px" as 641 to 900 px, the range of TWEAK114 and TWEAK115.
Extend their 641 px and wider rule inside the 900 px Tab Bar block of `single-column-m3.css`:
- each tab is a centred column (`flex-direction:column; align-items:center; gap:2px; padding:0 8px 2px`), so its Body Large label sits on one line under the icon;
- `#tabBar .tab .tab-icon{ width:20px; height:20px; }`;
- `#tabBar .tab-more{ display:none; }`: the More button and the menu button under the bar's right end open the same menu (`tabBarScroll.js` treats both as its openers), so the menu stays reachable.
Phones (640 px and below) keep the icon beside a wrapped Label Small label, and More.

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-25 22:11.

- `src/public/single-column-m3.css`: the 641 px and wider rule becomes a block of three rules (stacked tab, 20 px icon, More hidden), with its comment.
- `tests/single-column-sheets.test.ts`: TWEAK114/115's test becomes "between 641 and 900 px stacks each Body Large label on one line under a 20 px icon, and hides More; phones keep theirs".
- `tasks.md` T133.
- Checked in Edge on `/` (signed out): at 864 and 641 px a tab is a column 48 px tall with a 20 × 20 icon and a 16 px label, More is hidden and the menu button shows;
  at 640 px the tab is still a row and More shows.
- Tests written, not run (Run Tests is empty).

## TWEAK119 Phone Tab Bar Sizes
[X] Resolved
[ ] Run Tests

I changed some settings with the tab bar sizing in:  
- `src/public/single-column-m3.css`
- `src/public/phone-m3.css`

At 641px and wider it looks good. 

![alt text](image-37.png)

At 639px:
- left and right scroll arrows are too large
- too much space between tab bar and the content above it
- the refresh icon is too large
- the row with refresh icon and hamburger menu is too high

![alt text](image-39.png)

### RECOMMENDATION

**What makes 639 px bigger** (measured in Edge on `/`, 641 px against 639 px):

- **Scroll arrows:** `phone-m3.css` makes a visible arrow 48 px wide and at least 64 px tall (the 900 px sheet's are 32 × 32).
- **Space above the tabs:** that 64 px arrow sets the Tab Bar row's height, while the tabs are now 50 px (your edit), so the tabs sit 14 px down from the header;
  the header itself is 64 px on a phone against 56 px.
- **Refresh:** 48 px with a 28 px icon, against 30 px with a 20 px icon.
- **Refresh and menu row:** 64 px (`margin-bottom` and `::before` `64px`, buttons at `100% + 8px`), against 40 px;
  the menu button is 48 px with a 36 × 28 icon, against 40 px with 30 × 24.
  The first card starts at 212 px, against 178 px.

**Why they are that size:** the PHONE-LAYOUT-REDESIGN contract P3 (`specs/20261113-140600-PHONE-LAYOUT-REDESIGN/contracts/phone-layout.md`) gives every phone control a 64 × 64 px target: Refresh, All tabs and the maximized Back are "48 + halo" (48 px visible, 8 px invisible extension each side), and a tab is a 64 px row.
`tests/phone-sheets.test.ts` checks it.
Your 50 px tabs already depart from P3, and those tests will fail on `#tabBar .tab`.

Options:

- **a** _(recommended)_: use the 641–900 px sizes on a phone too, keeping at least a 48 × 48 px target (the WCAG and Material minimum) through invisible extensions:
  - arrows 32 px wide and 50 px tall (the tabs' height), each with its existing 16 px outward extension, so the tabs sit right under the header;
  - Refresh 32 px with a 20 px icon, the menu button 40 px with a 30 × 24 icon, the maximized Back 36 px with a 24 px icon, each keeping its 8 px halo (48 to 56 px targets);
  - the row 40 px (`margin-bottom`, `::before`, the menu's drop point), the buttons centred in it;
  - contract P3 amended (tabs: 50 px row; Refresh, All tabs, maximized Back, arrows: visible size + halo, at least 48 px) and `tests/phone-sheets.test.ts` to match.
  The phone header keeps 64 px.
- **b**: keep P3's 64 px targets and only tighten: arrows 50 px tall (so the tabs sit under the header), the row 56 px, Refresh and the menu button 48 px with smaller icons (20 px, 30 × 24);
  P3 amended for the 50 px tabs only.
  - Pros: larger targets.
  - Cons: Refresh still looks larger than at 641 px, and the row stays taller.

Say "tweak a" or "tweak b".

### ACCEPTED RECOMMENDATION

Accepted by "tweak a", 2026-11-26 08:31.

- `src/public/phone-m3.css` (≤ 640 px): the Home tab bar keeps its 641–900 px sizes.  
  - Scroll arrows 32 × 50 px, in line with the tabs, each `::after` reaching 16 px outward (48 px wide targets).  
  - Refresh 32 px with a 20 px icon, All tabs 40 px with a 30 × 24 icon, the maximized Back 36 px with a 24 px icon, each keeping its 8 px halo (48–56 px targets).  
  - The row under the tab bar is 40 px (margin, `::before`, the tab menu's top);
    with the maximized Back shown, Refresh sits 72 px from the right.  
- PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md`: P3 makes the Home tab bar's controls the exception (targets of at least 48 × 48 px);
  P4 gives the tab bar 50 px and its row 40 px.  
- `tests/phone-sheets.test.ts`: the three tab-bar buttons and the tabs leave the 48 px halo and 64 px row lists;
  new test "phone-m3.css: keeps the Home tab bar at its 641-900 px sizes, every control reaching a 48px target".  
- `tasks.md` T134.  
- Edge at 639 px on `/`: header 64, tab bar 64–114 with tabs and arrow at 64 (was 78), Refresh 32 with a 20 px icon, All tabs 40, row 114–154, first card at 174 (was 212).  
- Tests written, not run (Run Tests is empty).

## TWEAK120 Header Top Row By Width  
[X] Resolved  
[ ] Run Tests  

The goal of this TWEAK is to dynamically determine which elements appear in the top row of the header,  
shown in the red rectangle in the image below at 901px wide viewport:  

![alt text](image-44.png)  

The UserName will start at a max width of 300px with ellipsis if it overflows.

By default, all elements that fit within the top row of the header are displayed.  
This includes the Logo, CrowdPoll.vote branding, Search field, Create Poll link, User Name, Avatar, Avatar Chevron.


The following rules will apply as the viewport gets narrower:
1. As the viewport gets narrower,the Search field will shrink to a minimum of 200px wide
2. when the Search field reaches its minimum width of 200px, the field will be changed to just the search icon. Clicking the Search icon navigates to the Search Tab.  
3. the Username field will then shrink to a minimum of 200px wide with ellipsis if it overflows.  
4. Once the Username field reaches its minimum width, the Create Poll label will wrap similar to this mockup:  
![alt text](image-45.png)  
Notice that the line spacing will be adjusted so that the height of the label is not more than the icon height
5. narrowing further, the User Name will be hidden 

At that width, I don't think any other rules need to be applied, since the elements will probably all fit within the available space.  
But we will see. :-)






### RECOMMENDATION

Replace `headerFit.js`'s two steps (`no-name`, then `no-search`, which hid the whole search box) with your order, keeping its measure-and-step approach:  

1. The search box keeps shrinking to its 200 px minimum (as today).  
2. `search-icon`: the box narrows to its own 40 px icon, in place;
   clicking it opens the Search tab (or `/?tab=search` on another page), and the terms move to the Search tab field as before.  
3. The user name, at most 300 px with an ellipsis at every width, may now shrink;
   a name cut short below 200 px counts as not fitting (a shorter name keeps its own width).  
4. `wrap-create`: "Create" over "Poll", centred, in the Label Medium size on the 12 px Label Small line height, so the two lines are no taller than the 24 px icon.  
5. `no-name`: the name is hidden.  

Phones (≤ 640 px) are unchanged.  

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-26 09:43.

- `src/public/header-single-row-m3.css`: the name's 300 px maximum and ellipsis;
  the `search-icon` and `wrap-create` rules;
  the `no-search` rule is removed.  
- `src/public/headerFit.js`: the steps are `search-icon`, `wrap-create`, `no-name`;
  a name cut short below 200 px counts as an overflow;
  the terms hand-over follows `search-icon`.  
- `src/public/app.js`: while `search-icon` is set, submitting the header search (its icon) opens the Search tab.  
- Tests:
  - `tests/client-header-fit.test.ts`: rewritten for the new steps, including the icon opening the Search tab and the name's 200 px minimum;
  - `tests/helpers/single-column-page.ts`: the width model has the icon (40) and the wrapped label (70);
  - `tests/single-row-header-sheet.test.ts`, `tests/client-search-tab-field.test.ts` follow.  
- SINGLE-ROW-HEADER `contracts/ui-contracts.md` C2, C4, C6, C7;
  `tasks.md` T135.  
- Edge on `/` with a signed-in creator's header injected (long name):
  1400 px, all shown, name 300 px with ellipsis;
  1000 px, `search-icon`;
  850 px, name 209 px;
  820 px, `wrap-create` (link 109 → 84 px), name 204 px;
  800 px, `no-name`.  
- Tests written, not run (Run Tests is empty).

## TWEAK121 Phone Header Fits One Row  
[X] Resolved  
[ ] Run Tests  

Looks great 641px and up.  

We are now going to work on the phone view (≤ 480 px).
I am using BrowserStack to test the phone view.

![alt text](image-48.png)  

We are not going to use rules as we did for the larger viewports;  
the viewport is static using a CSS viewport width of 480px.  

Rather we are going to make all the header contents fit.  

First tweak is to reduce the padding of all elements within the viewport to 10px.
These elements will appear left to right as with all other viewports.  
Here is the first draft.

1. the width of the logo is set to 20px  
2. the width of the brand mark (CrowdPoll.voteTM) is set to 135px
3. the search icon will be set to 20px
4. the "Create Poll" icon is set to 20px wide
5. the "Create Poll" label will wrap and have a height of 20px.
6. the User Name will have a max width of 135px with ellipsis if necessary
7. the Avatar icon set to 20px wide
8. avatar chever size appropriately

Let's try that. :-)  

### RECOMMENDATION

Implement the draft in the phone layer (≤ 640 px), reading "padding of 10px" as the header's side padding and the gaps between its items:  

- Show Create Poll and the user name on phones (they were hidden there);
  give a member the Search icon the guest already has, left of Create Poll, opening the Search tab.  
- Logo 20 px wide, word mark 135 px, Search icon 20 px, Create Poll icon 20 px with "Create" over "Poll" on two 10 px lines, name at most 135 px with an ellipsis, avatar 20 px, chevron 16 px.  
- Touch targets: each control stays 48 px tall with a transparent extension of 8 px above and below and 5 px to each side (half the 10 px gap), so targets are 64 px tall and 30 to 55 px wide.  
- PHONE-LAYOUT-REDESIGN P2 (the label is 9 px, below the phone type scale), P3 (targets) and P4 (header) note the exceptions.  

### ACCEPTED RECOMMENDATION

Accepted automatically ("next", single recommendation), 2026-11-26 11:51.

- `src/public/phone-m3.css`: the header rules above;
  the Search, Create Poll and avatar controls get `inset:-8px -5px` halos.  
- `src/public/header-single-column-m3.css`: the phone header hides only the search box.  
- `src/public/app.js`: a signed-in header gets the Search icon before Create Poll (hidden above 640 px, as the guest's is).  
- `tests/phone-sheets.test.ts`: new test "phone-m3.css: fits the header on one row, 10px edges and gaps, 20px icons, each control a 64px-tall target";
  Search and avatar leave the 48 px halo list.  
- `tests/single-column-sheets.test.ts`: the compact header test now expects only the search box hidden.  
- PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` P2, P3, P4;
  `tasks.md` T136.  
- Edge at 480 px on `/` with a signed-in creator's header injected:
  logo 10–30, word mark 35–170, Search 180–200, Create Poll 219–264 (9 px label), name ending at 409, avatar 415–435, chevron ending at 455;
  a long name ("Bartholomew Montgomery-Fitzwilliam") is cut at 135 px and the row fits 465 px (Edge's scroll bar included).  
- Noted: the name keeps its 18 px phone size;
  the 9 px label is under the phone type scale, which BrowserStack will show best.  
- Tests written, not run (Run Tests is empty).

## TWEAK122 Fonts Currently In Use  
[X] Resolved  
[ ] Run Tests  

Please enumerate the fonts that are currently used.

### RECOMMENDATION

Answer the question with an inventory taken from the stylesheets and from Edge;  
change no code.  
Every face is a committed `woff2` file declared in `src/public/fonts/fonts.css`.  

| Font | Set by | Where it shows (Edge, 1280 px, signed out) |
|---|---|---|
| Barlow Condensed 400/500/600 | `--md-sys-typescale-font` (`m3-tokens.css`) | the M3 type everywhere: header, Tab Bar, cards' text and buttons, menus, dialogs, sign-in options (601 text elements on `/`) |
| Oswald | `--crowdpoll-card-title-font`, `--crowdpoll-card-subtitle-font` | a poll card's question and subtitle |
| Source Serif 4 | `--crowdpoll-notes-font` | poll notes |
| Inter | `site.css`, `pollCard.css`, `tabs.css` (pre-M3 sheets) | the footer, the `/privacy` and `/terms` text, and on the sign-in card shells (`/login`, `/create-account`, signed-out `/admin`) the subtitle, hint and main button |
| Fraunces | `pollCard.css` `.question`, `.live-results-title` | the sign-in card shells' title (`h1.question`); poll cards override it with Oswald |
| Roboto | `--crowdpoll-google-button-font` | only the "Sign in with Google" button on `/login` |
| System fonts | `styles.css` (`system-ui`), email templates (`-apple-system, Segoe UI, Roboto, Helvetica, Arial`) | browser default `monospace` for `code`; checkboxes; every email |

Notes:  

- Barlow Condensed 700 is declared but never loaded: no M3 rule asks for weight 700.
- `--crowdpoll-menu-font` (Inter) is defined in `m3-tokens.css` and pinned by `tests/m3-assets.test.ts`, but no rule uses it.
- The Inter and Fraunces on the card shells, the legal pages and the footer are left over from before M3.  
  If they should become Barlow Condensed (or Oswald for the title), that is a follow-up tweak.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-26 18:28.

- No code, test or artifact changed: the tweak asked a question, answered above.
- Edge check: `/`, `/privacy`, `/terms`, `/login`, `/create-account` and `/admin` (signed out) at 1280 px, counting the computed first font family of every visible element with text, and `document.fonts` for the faces loaded; the table above is the result.
- No tests written (nothing changed).

## TWEAK123 Roboto Replaces Inter  
[X] Resolved  
[ ] Run Tests  

We need to have more consistency with the fonts.  

Can we replace Roboto with Inter,  
or is it part of Google's branding?
If it is, can we replace Inter with Roboto?

### RECOMMENDATION

Roboto is part of Google's branding:  
Google's sign-in button guidelines set its label in Roboto Medium, which is why TWEAK69 kept Roboto for `.oauth-google`.  
So keep Roboto, and replace Inter with Roboto everywhere Inter is still used:  

- `src/public/site.css` (15 rules) and `src/public/pollCard.css` (6 rules): `font-family:'Roboto', sans-serif;`.
- `src/public/pollCard.css` and `src/public/tabs.css` page stacks: `'Roboto', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (the trailing `Roboto` fallback goes).
- `--crowdpoll-menu-font` in `src/public/m3-tokens.css` (unused today): `'Roboto', sans-serif`.
- Inter is then unused: remove its two `@font-face` rules from `src/public/fonts/fonts.css`, and `inter-latin.woff2`, `inter-latin-ext.woff2` and `OFL-inter.txt`.

What changes on screen: the footer, the `/privacy` and `/terms` text, and the sign-in cards' subtitle, hint and main button move from Inter to Roboto, at the same sizes and weights;  
Roboto is a little narrower.  
The sign-in cards' Fraunces title is not part of this tweak.  

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-26 19:32.

- `src/public/site.css`, `src/public/pollCard.css`, `src/public/tabs.css`: Inter → Roboto, as above.
- `src/public/m3-tokens.css`: `--crowdpoll-menu-font:'Roboto', sans-serif;` and its comment.
- `src/public/fonts/fonts.css`: the Inter `@font-face` rules removed;
  `inter-latin.woff2`, `inter-latin-ext.woff2`, `OFL-inter.txt` deleted (`git rm`).
- `tests/m3-assets.test.ts`: the Barlow Condensed and menu-font tests expect Roboto, not Inter;
  new test "uses Roboto, not Inter, as the legacy sheets' sans, and no longer ships Inter".
- `tasks.md` T137.
- Edge, 1280 px, signed out: `/` footer, `/privacy` (184 text elements), `/login` and `/create-account` card text now render in Roboto;
  no page loads Inter;
  Google's button is still Roboto;
  Barlow Condensed, Oswald, Source Serif 4 and the card shells' Fraunces title are unchanged.
- Tests written, not run (Run Tests is empty).

## TWEAK124 Replace Oswald with Fraunces  
[X] Resolved  
[ ] Run Tests  

Replace Fraunces with Oswald

### RECOMMENDATION

The heading says "Replace Oswald with Fraunces" and the requirement says "Replace Fraunces with Oswald";
they ask for opposite changes, so both are offered.  
Today:  

- **Oswald** (`--crowdpoll-card-title-font`, `--crowdpoll-card-subtitle-font` in `src/public/m3-tokens.css`): every poll card's question (weight 450) and subtitle (weight 250), on `/` and maximized.
- **Fraunces** (`src/public/pollCard.css` `.question`, weight 600): only the sign-in cards' title ("Sign in", "Create your account", the signed-out `/admin` card);
  also `.live-results-title`, a rule no page uses.

**Option A** _(recommended — the requirement as written, and the last pre-M3 font goes)_: Fraunces → Oswald.  

- `src/public/pollCard.css`: `.question` and `.live-results-title` take `font-family:'Oswald', sans-serif;` (weight, size and spacing unchanged, so the sign-in titles become Oswald 600).
- `src/public/fonts/fonts.css`: the two Fraunces `@font-face` rules removed;
  `fraunces-latin.woff2`, `fraunces-latin-ext.woff2`, `OFL-fraunces.txt` deleted.
- `tests/m3-assets.test.ts`: a test that no sheet names Fraunces and that `pollCard.css` sets `.question` in Oswald.
- Result: four families in all — Barlow Condensed (the UI), Oswald (every card title), Source Serif 4 (notes), Roboto (legacy text and Google's button).

**Option B** _(the heading as written)_: Oswald → Fraunces.  

- `src/public/m3-tokens.css`: `--crowdpoll-card-title-font` and `--crowdpoll-card-subtitle-font` become `'Fraunces', serif`.
- Fraunces is a serif with weights 400–700 only: the subtitle's 250 renders as 400 and the title's -0.04em tracking (set for a condensed face) would be tight;
  the weights and tracking would want retuning on BrowserStack.
- Poll card titles grow wider (Fraunces is not condensed), so long questions wrap onto more lines.
- `src/public/fonts/fonts.css`: the Oswald `@font-face` rules removed, `oswald-latin*.woff2` and `OFL-oswald.txt` deleted;
  `tests/m3-assets.test.ts` follows.

### ACCEPTED RECOMMENDATION

Option A accepted by "tweak a", 2026-11-26 20:25: Fraunces → Oswald.

- `src/public/pollCard.css`: `.question` and `.live-results-title` take `font-family:'Oswald', sans-serif;` (weight 600, size and spacing unchanged).
- `src/public/fonts/fonts.css`: the Fraunces `@font-face` rules removed;
  `fraunces-latin.woff2`, `fraunces-latin-ext.woff2`, `OFL-fraunces.txt` deleted (`git rm`).
- `tests/m3-assets.test.ts`: new test "sets the sign-in cards' title in Oswald, and no longer ships Fraunces".
- `tasks.md` T138.
- Edge, 1280 px, signed out: the `/login` and `/create-account` titles (`h1.question`) render in Oswald;
  no page loads Fraunces;
  `/` is unchanged (Barlow Condensed, Oswald, Source Serif 4, Roboto footer).
- Tests written, not run (Run Tests is empty).

## TWEAK125 Barlow Condensed Or Oswald  
[X] Resolved  
[ ] Run Tests  

Does it make sense to replace Barlow Condensed with Oswald?  
They are very similar and I want consistency.

### RECOMMENDATION

Both are condensed sans faces, but they do different jobs:  

- **Oswald** is a display face, drawn for headlines: tall, dark and tightly spaced.
  It sets the poll card titles and subtitles (and now the sign-in titles), at 18–30 px.
- **Barlow Condensed** is drawn to work as text too, with open letter shapes.
  It sets everything else: the header, the Tab Bar, buttons, counts, menus, dialogs and labels, down to 9–14 px (601 text elements on `/`).

Edge, `/` signed out, the same text with `--md-sys-typescale-font` switched to Oswald by script:  

| Width | Element | Barlow Condensed | Oswald |
|---|---|---|---|
| 1280 | Vote buttons | 95–100 px | 102–107 px |
| 1280 | Vote totals | 42–54 px | 49–60 px |
| 700 | Tabs | 63–111 px | 66–120 px |
| 480 | Vote buttons | 129–135 px | 137–144 px |
| 480 | Tabs | 77–103 px | 80–109 px |

Oswald runs 5–15% wider at the same size, and its 400/500 weights look a step heavier.  
Card heights and the header step did not change in these checks;
the signed-in phone header (TWEAK121) has about 10 px to spare, so the name would cut off sooner.  

**Option A** _(recommended)_: keep both.  

- A headline face beside a text face is the usual way to pair type, and the two already share the same condensed, upright look.
  Oswald at 9–14 px (the Create Poll label, vote counts, tab labels) is harder to read than Barlow Condensed.
- No change;
  the site keeps four families, each with one job (Barlow Condensed UI, Oswald titles, Source Serif 4 notes, Roboto legacy text and Google's button).

**Option B**: replace Barlow Condensed with Oswald.  

- `src/public/m3-tokens.css`: `--md-sys-typescale-font:'Oswald', system-ui, -apple-system, "Segoe UI", sans-serif;`.
- `src/public/fonts/fonts.css`: the eight Barlow Condensed `@font-face` rules removed;
  the eight `barlow-condensed-*.woff2` files and `OFL-barlow-condensed.txt` deleted (Oswald's one variable file covers 200–700).
- `tests/m3-assets.test.ts` (the site-sans test) and `README.md` ("in the Barlow Condensed typeface") follow.
- Text grows 5–15% wider, so labels wrap sooner; the phone header, Tab Bar and card buttons would want a BrowserStack check.

### ACCEPTED RECOMMENDATION

Option B accepted by "tweak b", 2026-11-27 01:00: Oswald replaces Barlow Condensed.

- `src/public/m3-tokens.css`: `--md-sys-typescale-font:'Oswald', system-ui, -apple-system, "Segoe UI", sans-serif;`.
- `src/public/fonts/fonts.css`: the eight Barlow Condensed `@font-face` rules removed;
  the eight `barlow-condensed-*.woff2` files and `OFL-barlow-condensed.txt` deleted (`git rm`).
- `tests/m3-assets.test.ts`: the site-sans test expects Oswald and no Barlow Condensed in `fonts.css`.
- `README.md`: "in the Oswald typeface (notes in Source Serif 4)".
- `tasks.md` T139.
- Edge, 1280 px: every M3 text element on `/` (663) and the `/login` card renders in Oswald;
  the page loads three families: Oswald, Source Serif 4, Roboto.
- Edge, 480 px, signed-in header added by script: still one row (465 px);
  "David Brooks" is 92 px wide (83 px in Barlow Condensed), a long name is cut at 135 px with "…".
- Tests written, not run (Run Tests is empty).

## TWEAK126 Phone Header Sizes And Name Font  
[X] Resolved  
[ ] Run Tests  

I'm back to working on the top header row after reducing the number of fonts. 
The branding revolves around Oswald, Roboto and Source Serif 4.  

In the header:  
1. render the user name using Roboto, and the next smaller font size
2. the width of the logo is set to 22px
3. the width of the brand mark (CrowdPoll.voteTM) is set to 165px
4. the search icon aligned to the right beside the "Create Poll" icon
5. the "Create Poll" label will wrap and have a height of 22px.
6. the Avatar icon set to 22px wide
7. avatar chevron size appropriately with Avatar icon

### RECOMMENDATION

Read as the phone header of TWEAK121 (640 px and below), where the logo, word mark, Search and avatar sizes live;
the name's font family is brand, so it is Roboto at every width, and only its size steps down on phones.  

1. User name: a new token `--crowdpoll-user-name-font:'Roboto', …` (`src/public/m3-tokens.css`), set on `#header-username` in `src/public/header-tab-bar-m3.css`;
   on phones Label Medium (15 px) in place of the inherited Label Large (18 px), the next size down.
2. `.brand-logo{ width:22px; }`.
3. `.brand-wordmark{ width:165px; }`.
4. Search moves right, beside Create Poll: `.site-header > .header-search-tab-btn{ margin-left:auto; }` and `.header-search-tab-btn + .header-nav{ margin-left:0; }` (a guest's Search, inside the actions, is unchanged).
5. The Create Poll label keeps its 9 px font on an 11 px line: "Create" over "Poll", 22 px.
6. Avatar 22 px.
7. Chevron 18 px (the 16:20 ratio it had with the 20 px avatar).

The wider word mark leaves no room for a 135 px name, so the name also shrinks to the space left (the actions may shrink, the brand, Search, Create Poll and avatar button may not), still cut with "…".  

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 01:17.

- `src/public/phone-m3.css`: the sizes above;
  `.brand, .header-search-tab-btn, .header-nav, .header-user .avatar-btn{ flex-shrink:0; }`, `.site-header > .header-actions{ flex-shrink:1; min-width:0; }`, `.header-user{ min-width:0; }`;
  `#header-username` at Label Medium.
- `src/public/m3-tokens.css`: `--crowdpoll-user-name-font`;
  `src/public/header-tab-bar-m3.css`: `#header-username{ font-family:var(--crowdpoll-user-name-font); }`.
- `tests/phone-sheets.test.ts`: the one-row header test follows (22/165 px, Search placement, avatar 22 px, chevron 18 px, 11 px label lines, the name's size and Roboto token, the shrinking actions).
- PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` P2 (11 px label lines), P3 (22 px avatar), P4 (the header row);
  `tasks.md` T140.
- Edge, 480 px, signed-in header added by script, row 465 px:
  logo 10–32, word mark 37–202, Search 228–248, Create Poll 258–305 (two 11 px lines), "David Brooks" 315–405 in Roboto 15 px, avatar 411–433, chevron ends at 455;
  a long name is cut at 105 px and the row still fits.
- Edge, 640 px: the long name has its full 135 px;
  480 px signed out: the guest header fits (465 px);
  1280 px: the name is Roboto 14 px, nothing else changed.
- Tests written, not run (Run Tests is empty).

## TWEAK127 Tan Header Edges And One-Row Tab Bar  
[X] Resolved  
[ ] Run Tests  

![alt text](image-49.png)

For the changes indicated in the image above,  
also document where the changes are made in the CSS/html 
so that I can make manual tweaks quickly to get it just right.

### RECOMMENDATION

The image asks for nine changes;
the header ones (edges, avatar, chevron) are brand colours and apply at every width, the Tab Bar ones apply to phones (640 px and below), where the screenshots are.  

1. Header edges: at the top and the bottom of the header, three 1 px lines, tan dark, tan medium, tan light, top to bottom (as the zoomed sample), across the whole window.
2. Default avatar: a tan dark circle with a tan light figure.
3. Chevron: tan dark.
4. Tab labels: one step under Label Small, 13 px (Label Small is the smallest M3 label token, so `- 2px`).
5. Tab padding: 10 px each side, was 12 px.
6. Scroll arrows: a 32 px circle (was 32 × 50) with a 4 px pulse (was 8 px).
7. More tab: hidden.
8. Kebab: the All tabs button moves into the bar's row, after the right arrow, as a black kebab (the same menu as the list icon); the tabs scroll to its left and it does not move.
9. Refresh: hidden for now;
   with the menu button gone too, the 40 px row under the bar goes, except while the maximized Back shows.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 02:21.

Where each change is made, for manual tweaks:

| # | Change | File and line | What to edit |
|---|---|---|---|
| 1 | Edge colours and thickness | `src/public/m3-tokens.css:27` | `--header-edge-lines`: the three stops `0 1px`, `1px 2px`, `2px 3px` |
| 1 | Edge placement | `src/public/header-fixed-m3.css:27` | `#site-header::before` background: `top / 100% 3px`, `bottom / 100% 3px` (3px = total height) |
| 1 | Old 1 px divider (pages without a Tab Bar) | `src/public/header-fixed-m3.css:28` | `display:none` |
| 2 | Avatar colours | `src/public/avatar-default.svg:4-6` | `fill="#7A6226"` (circle), `fill="#FFCD50"` (head, body) |
| 3 | Chevron colour | `src/public/header-tab-bar-m3.css:257` | `color:var(--crowdpoll-tan-dark)` |
| 3 | Chevron size (phones) | `src/public/phone-m3.css:31` | `width:18px; height:18px` |
| 4, 5 | Tab label size, padding | `src/public/phone-m3.css:77-84` | `padding:0 10px`, `font-size:calc(var(--md-sys-typescale-label-small-size) - 2px)` |
| 6 | Arrow circle | `src/public/phone-m3.css:90` | `height:32px` (width on line 88) |
| 6 | Arrow pulse | `src/public/phone-m3.css:91-96` | `@keyframes tab-arrow-pulse-small`, `4px` at 70% |
| 6 | Arrow tap area | `src/public/phone-m3.css:97-99` | `inset:-9px 0`, `left:-16px`, `right:-16px` |
| 7 | More hidden | `src/public/phone-m3.css:107` | `#tabBar .tab-more{ display:none; }` |
| 8 | Kebab place and size | `src/public/phone-m3.css:113` | `width/height:40px`, `margin-right:-8px`, `color` (the circle) |
| 8 | Kebab icon size | `src/public/phone-m3.css:120` | `.tab-bar-wrap .tab-menu-btn svg{ width:24px; height:24px; }` |
| 8 | Kebab dots colour | `src/public/phone-m3.css:116` | `.tab-menu-kebab-dot{ fill:… }` |
| 8 | Kebab hover circle | `src/public/phone-m3.css:121` | `::before` 32 px |
| 8 | Kebab markup | `src/public/index.html:102`, `src/public/pageTabBar.js:34` | `<svg class="tab-menu-kebab">` (change both) |
| 8 | Menu position | `src/public/phone-m3.css:125` | `.tab-menu{ top:100%; right:16px; }` |
| 8 | 641-900 px keeps the list icon | `src/public/single-column-m3.css:133` | `.tab-menu-btn .tab-menu-kebab{ display:none; }` |
| 9 | Refresh hidden, no row under the bar | `src/public/phone-m3.css:101-106` | `margin-bottom:0`, `::before{ height:0 }`, the maximized-Back exceptions, `.tab-refresh--icon{ display:none; }` |

- Tests: `tests/phone-sheets.test.ts` (the phone Tab Bar test rewritten; the extras-tabs test expects the new Home tab size);
  `tests/header-fixed-sheet.test.ts` (the edges);
  new `tests/header-tan-accents.test.ts` (avatar colours and valid SVG comments, chevron colour, kebab markup in both files).
- `COLOR-CONTRAST.md` Change log "tan header edges, avatar and chevron";
  PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` P3, P4;
  `tasks.md` T141.
- Edge, 480 px, signed-in header added by script: the tan edges at 0–3 and 61–64 px;
  tabs 13 px with 10 px padding;
  left arrow 14–46, tabs 50–381, right arrow 385–417, kebab 417–457;
  no More, no Refresh, no row under the bar (the first card at 134 px, was 174);
  the menu opens under the bar (114 px);
  the avatar tan, the chevron `rgb(122, 98, 38)`.
- Edge, 800 px: the list icon stays under the bar with Refresh;
  1280 px: the tan edges and the tan avatar, nothing else changed.
- The dev server keeps `index.html` in memory: restart it to see the kebab on `/` (the Edge check injected the new markup).
- The extras tabs of a maximized card keep Label Small (15 px); they are not the Tab Bar.
- Tests written, not run (Run Tests is empty).

## TWEAK128 Green Header Edges, Avatar And Black Chevron  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

![alt text](image-50.png)

### RECOMMENDATION

The tweak is the screenshot of your hand edits since TWEAK127;
it shows green header edges, a green avatar with a white figure, and the chevron dark.  
The recommendation keeps every hand edit and finishes it:  

1. Header edges: `--header-edge-lines` (`src/public/m3-tokens.css:28-31`) is now 7 px (1 px green 50 %, 3 px green 80 %, 3 px green 100 %), but `src/public/header-fixed-m3.css:27-34` still paints only 3 px of it;
   so the screenshot shows 1 px green 50 % and 2 px green 80 %, and the green 100 % line never shows.
   The two options below differ only here.
2. Chevron: `color:var(#000000)` (`src/public/header-tab-bar-m3.css:257`) is not valid CSS, so the browser drops it and the chevron keeps the button's green (on-surface-variant);
   `var(--md-sys-color-on-surface)` is `#000000` in Light and `#FFFFFF` in Dark, so it is black on the Light header and stays visible on the Dark one (black there would fail the 3:1 of a graphic).
   Your sizes stay: 30 px above phones, 24 px on phones.
3. Avatar: kept, `#2C6A46` (green 100 %) with a white figure, 6.5:1;
   its comment still says tan, so it is rewritten.
4. Tab padding: your `0 12px` stays (`src/public/phone-m3.css:81`);
   the comment on line 76 and the test still say 10 px, so they follow it.
   Avatar and chevron 24 px on phones (lines 30-31) stay too.
5. Tests: `tests/header-tan-accents.test.ts` becomes the green avatar and the on-surface chevron (renamed `header-accents.test.ts`);
   `tests/header-fixed-sheet.test.ts` the green edges;
   `tests/phone-sheets.test.ts` 12 px padding and 24 px avatar and chevron.
6. Docs: `COLOR-CONTRAST.md` Change log (green edges, avatar 6.5:1, chevron on-surface);
   PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` P3 (12 px);
   `tasks.md` T142.

**Options for the edges:**

- **A** _(recommended)_: show all 7 px, as the token says: the painted height becomes 7 px at the top and the bottom (`top / 100% 7px`, `bottom / 100% 7px`).
  - Pros: the three greens you wrote all show.
  - Cons: 4 px more edge than the screenshot;
    the bottom edge covers 7 px of the 64 px header.
- **B**: keep exactly the screenshot (3 px): the token becomes `green 50 % 0 1px, green 80 % 1px 3px`, the painted height stays 3 px.
  - Pros: what you see now is what is kept;
    the token and the paint agree.
  - Cons: green 100 % is dropped from the edge.

Type or Say "tweak a" or "tweak b".  

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer, 2026-11-27 09:02;
neither option was taken and the hand edits stay exactly as they are, with no code, test or artifact changed.  

Left as they are, for a later tweak:

- The edges paint 3 px of the 7 px `--header-edge-lines`, so green 100 % does not show.
- `color:var(#000000)` on the chevron (`src/public/header-tab-bar-m3.css`) is invalid and ignored;
  the chevron keeps the button's on-surface-variant colour.
- The comment in `src/public/avatar-default.svg` still says tan;
  the phone-m3.css tab comment still says 10 px.
- Postponed tests that will fail against the hand edits: `tests/header-tan-accents.test.ts` (tan avatar and chevron), `tests/header-fixed-sheet.test.ts` (tan `--header-edge-lines`), `tests/phone-sheets.test.ts` (`padding:0 10px`).
- `COLOR-CONTRAST.md`'s 2026-11-27 Change log entry and T141 still describe the tan edges, avatar and chevron.

## TWEAK129 Tab Label Line Spacing  
[X] Resolved  
[ ] Run Tests  
How is the vertical spacing between lines of a Tab's text reduced?

### RECOMMENDATION

The tweak is a question, so the recommendation is the answer;
no code changes.  

- Only phones (640 px and below) wrap a tab's label onto two lines (`white-space:normal`, `src/public/single-column-m3.css:92`);
  from 641 px up the labels stay on one line (`white-space:nowrap`, line 100).
- The space between the two lines is the label's `line-height`, set in `src/public/phone-m3.css:83`:
  `line-height:var(--md-sys-typescale-label-small-line-height);`, which is 18 px on phones (`src/public/m3-tokens.css:343`) for a 13 px label, so about 5 px between the lines.
- To reduce it for the Tab Bar only, change that line, e.g. `line-height:calc(var(--md-sys-typescale-label-small-line-height) - 4px);` (14 px);
  a calc on the token keeps the M3 sheet free of literal sizes, like the `font-size` above it.
  Do not change the token in `m3-tokens.css`: every Label Small text on phones uses it.
- Going below the font size (13 px) makes the two lines touch;
  the tab's height does not change (`min-height:50px`, line 79), so the label just sits tighter beside its icon.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 09:09;
answered, no code, test or artifact changed.  

| Change | File and line | What to edit |
|---|---|---|
| Line spacing of a wrapped tab label (phones) | `src/public/phone-m3.css:83` | `line-height:calc(var(--md-sys-typescale-label-small-line-height) - 4px);` |

## TWEAK130 Record The Phone Header Hand Edits  
[X] Resolved  
[ ] Run Tests  

I tidied these up:   
```
  Things you may want to tidy up later:
  - Leftover declarations: phone-m3.css still has the old #header-username rule commented out. Several rules also declare font-size and line-height twice, so only the second of each pair applies.
  - Comments that don't match the values: the Create Poll font-size comment says "× 0.8 = 12px" but the value is * 0.7. The line-height comment says "× 1.0 = 15px" but the value is * 0.9, which is 13.5 px.
```
Document the hand edits I made in this TWEAK.

Fix the test, but don't run it yet.
```
  - Tests: phone-sheets.test.ts still expects the old phone header values: one line, gap:6px, and the old line heights. It will fail along with the three suites I mentioned earlier.
```  

### RECOMMENDATION

Record the hand edits (commit `75e8a83` and the tidy-up since), finish the tidy-up, and bring `tests/phone-sheets.test.ts` in line, without running it.  

1. Finish the tidy-up: the Create Poll rule (`.header-nav-link` in `src/public/phone-m3.css`) still declared `font-size` and `line-height` twice, and its two comments did not match;
   keep the values in force (`* 0.7`, `* 0.9`), drop the overridden ones (`* 0.6`, `11px`), and correct the comments (10.5 px, 13.5 px).
   Nothing renders differently.
2. Document the hand edits (the table below), in `contracts/phone-layout.md`, `tasks.md` T142 and, for the glows, the `COLOR-CONTRAST.md` Change log.
3. Fix `tests/phone-sheets.test.ts`:
   - its `declarationsOf()` helper did not leave comments out, so a comment just above a rule hid that rule (the Tab Bar test of TWEAK127 found no `#tabBar .tab` declarations), and a comment inside one became part of its text;
     it now strips comments first;
   - the header test expects the two-line user name, `gap:2px`, the new Create Poll sizes and the user name's `letter-spacing`;
   - the Tab Bar test expects the tabs' tighter line height.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 10:01.

The hand edits, where they are:

| Change | File and line | Value |
|---|---|---|
| User name 2 px from the avatar (phones) | `src/public/phone-m3.css:29` | `.header-user{ gap:2px; }` (was 6 px) |
| User name on up to two lines, ellipsis on the second (phones) | `src/public/phone-m3.css:33-48` | `display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; line-clamp:2; white-space:normal; overflow-wrap:anywhere;` (was one line, `text-overflow:ellipsis`) |
| User name right-aligned, 125 px wide, 10 px after it (phones) | `src/public/phone-m3.css:33-48` | `text-align:right; max-width:125px; padding-right:10px;` (was 135 px) |
| User name size and line (phones) | `src/public/phone-m3.css:33-48` | `calc(var(--md-sys-typescale-label-medium-size) * 0.9)` (13.5 px) on `* 1.0` (15 px) lines (was Label Medium, 15 on 20 px) |
| User name letter spacing (every width) | `src/public/header-tab-bar-m3.css:243-246` | `letter-spacing:-0.04em;` |
| Create Poll label (phones) | `src/public/phone-m3.css:52-63` | `calc(var(--md-sys-typescale-label-small-size) * 0.7)` (10.5 px) on `* 0.9` (13.5 px) lines, `padding-right:10px` (was × 0.6 on 11 px) |
| Tab Bar label lines (phones) | `src/public/phone-m3.css:95-102` | `line-height:calc(var(--md-sys-typescale-label-small-line-height) - 3px);` (15 px, was 18 px); `gap:6px` between icon and label |
| Header glows (every width, both schemes) | `src/public/m3-tokens.css:207, 209` | `--header-glow-left-size:140%` (was 90 %), `--header-glow-right-size:0%` (was 30 %, the right glow off) |

- Tidy-up finished: the Create Poll rule keeps one `font-size` and one `line-height`, with true comments (15px × 0.7 = 10.5px, 15px × 0.9 = 13.5px);
  the values in force are unchanged.
- Tests (written, not run): `tests/phone-sheets.test.ts`:
  - `declarationsOf()` strips comments before matching rules;
  - the header test is now "... the user name on up to two right-aligned lines ...", with the values above;
  - the Tab Bar test adds the tabs' line height.
- Docs: PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` (the type exception for Create Poll and the user name, the Home tab bar tabs row, the Header row);
  `COLOR-CONTRAST.md` Change log "header glows: the left one across the window, the right one off";
  `tasks.md` T142.
- Checked: `phone-m3.css` parses (esbuild);
  `tsc --noEmit` is clean;
  a scratch copy of the fixed helper returns exactly the strings the tests expect.
- Still failing when the postponed tests run, from TWEAK128 (accepted as-is): `tests/header-tan-accents.test.ts` and `tests/header-fixed-sheet.test.ts` (the tan avatar, chevron and edges).

## TWEAK131 Header In Two Sections With Their Own Backgrounds  
[X] Resolved  
[ ] Run Tests  
Divide the header up into two distinct sections that can have background of their own.  

Make the lines above and below the first row, part of the first row.  

### RECOMMENDATION

The header is already two boxes, the first row (`#site-header`, 64 px) and the Tab Bar (`.tab-bar-wrap`), each over its own colour (`--header-paper`, `--tab-bar-background`);
but both draw the same window-wide `--header-glows`, so they read as one band, and the tan edges were added on top of the first row's glow layer by a separate rule.  

1. Two tokens in `src/public/m3-tokens.css`, one background per section, drawn beneath its content:
   - `--header-row-background`: the first row's, holding its top and bottom edges, then the glows;
   - `--tab-bar-section-background`: the Tab Bar's, the glows, also under the strip below it on narrow screens.
   Both start as today's band, so nothing looks different until one is set.
2. The edges become part of the first row's background, and `--header-edge-height` (3 px) sets how much of `--header-edge-lines` each edge shows, so a thicker set of lines needs only that token changed.
3. `src/public/header-fixed-m3.css` draws each section from its token, and loses the separate edges rule and its comment (the sheet's test allows no comments).

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 10:05.

Where to give each section its own background:

| Section | Token | File and line | Today |
|---|---|---|---|
| First row (logo, Search, Create Poll, user) | `--header-row-background` | `src/public/m3-tokens.css:231-234` | the tan edges top and bottom, then `var(--header-glows)` |
| First row's colour, under it | `--header-paper` | `src/public/m3-tokens.css:79` (Light), `:164` (Dark) | white; `var(--paper)` |
| Edge thickness | `--header-edge-height` | `src/public/m3-tokens.css:29` | `3px` |
| Tab Bar, and the strip under it (900 px and below) | `--tab-bar-section-background` | `src/public/m3-tokens.css:235` | `var(--header-glows)` |
| Tab Bar's colour, under it | `--tab-bar-background` | `src/public/m3-tokens.css:89` (Light), `:174` (Dark) | `var(--header-paper)` |

- A token holds one or more background layers, e.g. `--tab-bar-section-background:linear-gradient(#FFE0E0,#FFE0E0);`;
  to keep the edges in the first row, keep its two `var(--header-edge-lines) …` layers first.
  Set per scheme by putting it in `:root:not([data-theme="dark"])` and `:root[data-theme="dark"]`.
- Drawn by `src/public/header-fixed-m3.css:22` (the first row), `:27` (the Tab Bar, its line on top) and `:43` (the strip under it).
- Tests (written, not run): `tests/header-fixed-sheet.test.ts` (the two sections, the edges in the first row's token, no comment in the sheet);
  `tests/m3-assets.test.ts` (the layers read the two tokens, both built from `--header-glows`).
- Docs: `COLOR-CONTRAST.md` item 9 (the header's glows);
  `tasks.md` T143.
  No Change log entry: no colour changed.
- Edge: at 480 and 1280 px the header and Tab Bar are pixel-identical to before;
  with the first row set to light blue and the Tab Bar to light pink by script, each section took its own colour, the tan edges stayed at the first row's top and bottom.
- `tsc --noEmit` is clean;
  both sheets parse.

## TWEAK132 Raised Bevel On The First Row  
[X] Resolved  
[ ] Run Tests  

I want to try something new.  
The tan lines above and below the first row don't give me the elevated look I want to try.  

Can you make the top row look like the image below, but with the same background color it has now?  
![alt text](image-51.png)

### RECOMMENDATION

The sample (`image-51.png`, 66 px tall, on grey `#C0C0C0`) is a raised bevel: a soft white highlight 6 px deep near the top, and near the bottom a soft dark line 6 px deep with a faint light line under it (8 px in all);
measured pixel by pixel, the highlight peaks at 89 % white, the dark line at 78 % black, the light line under it at 29 % white.  

In both options:
- the tan lines leave the first row;
  the two bevel bands take their place as layers of `--header-row-background` (TWEAK131), over the glows and `--header-paper` as now, so the background colour stays.
- the bands are white and black at those strengths, not greys, so they lighten and darken whatever colour is under them, in Light and in Dark;
  two new tokens hold them, `--header-bevel-highlight` and `--header-bevel-shadow`.
- `--header-edge-lines` stays defined (unused) so the tan edges can come back by putting its two layers back;
  `--header-edge-height` goes.
- Tests: `tests/header-fixed-sheet.test.ts`, `tests/m3-assets.test.ts` follow the new layers;
  `COLOR-CONTRAST.md` item 9 and a Change log entry;
  `tasks.md` T144.

The options differ only in where the bands sit (preview of both at 480 px, A above B: `C:/Users/roadr/AppData/Local/Temp/claude/d9d1e50b84273630/af38bff7-ace6-4f05-b8c2-e73d16754f77/scratchpad/s132AB.png`):

- **A** _(recommended)_: at the row's own edges: the highlight in its top 6 px, the dark line and its light line in its bottom 8 px.
  - Pros: the whole row reads as one raised bar;
    the bands stay clear of the logo, Search, Create Poll and the avatar (their 48 px controls sit from 8 to 56 px).
  - Cons: not the sample line for line: it has no flat margin outside the bands.
- **B**: where the sample has them: the highlight 11 px from the top, the dark line ending 8 px from the bottom, as in the 66 px sample.
  - Pros: the sample, line for line.
  - Cons: the bands run behind the controls (the dark line crosses the bottom of the avatar and Create Poll), and the top 11 px and bottom 8 px of the row are left flat.

Type or Say "tweak a" or "tweak b".  

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer ("tweak a"), 2026-11-27 10:43.

Two of the developer's edits made before it were kept, so it differs from the recommendation in two ways:
- the first row's colour is the developer's `var(--crowdpoll-green-40-percent)` (in place of the glows), and the bevel lies over it;
- the developer's commented-out tan-edges version of `--header-row-background` stays, so `--header-edge-height` stays too (not removed as recommended), and uncommenting it brings the tan edges back.

| Change | File and line | What to edit |
|---|---|---|
| Highlight along the top | `src/public/m3-tokens.css:32` | `--header-bevel-highlight`: six 1 px steps of white, 17 % to 89 % to 6 % |
| Dark line and light line along the bottom | `src/public/m3-tokens.css:33` | `--header-bevel-shadow`: six 1 px steps of black, up to 78 %, then two of white, 29 % and 8 % |
| Where they sit, and the row's colour | `src/public/m3-tokens.css:240-243` | `--header-row-background`: `top / 100% 6px`, `bottom / 100% 8px`, `var(--crowdpoll-green-40-percent)` |

- Contrast, open: `--crowdpoll-green-40-percent` is set in the shared `:root`, so Dark gets it too;
  in Light, `--header-text` (black) on it is 11.2:1 and `--header-link` 3.44:1, but in Dark `--header-text` (white) on it is 1.87:1, below the Required 4.5:1 of `--header-text` / `--header-paper`.
  `tests/color-contrast.test.ts` will not catch it, because it checks the tokens and the row now paints over `--header-paper`.
  Recorded in the `COLOR-CONTRAST.md` Change log; a later tweak can set the row colour per scheme, or make it `--header-paper` itself.
- Tests (written, not run): `tests/header-fixed-sheet.test.ts` (the bevel tokens and their place in `--header-row-background`);
  `tests/m3-assets.test.ts` (no longer expects the first row to hold the glows).
- Docs: `COLOR-CONTRAST.md` item 9 and Change log "the first row raised by a bevel";
  `tasks.md` T144.
- Edge, 480 px: the highlight peaks at the row's third pixel (`rgb(245, 248, 246)`), the dark line 5 px from its bottom (`rgb(38, 43, 40)`), the light line under it at 2 px from the bottom;
  the controls are clear of both;
  `tsc --noEmit` is clean, `m3-tokens.css` parses.

## TWEAK133 Enumerate The Fonts In Use  
[X] Resolved  
[ ] Run Tests  

Now that we have reduced the number of fonts, 
again, please enumerate the fonts that are currently used.

### RECOMMENDATION

The tweak is a question, so the recommendation is the answer;
no code changes.  

Three families are committed and loaded (`src/public/fonts/fonts.css`, each a latin and a latin-ext `woff2` with its OFL licence), and no others:
every page loads `fonts.css`, and Edge (home at 1280 and 480 px, `/privacy`, `/login`) loaded only these three.  

| Family | Weights in the file | Rendered weights | Where |
|---|---|---|---|
| Oswald | 200–700 | 250, 400, 450, 500, 600 | the M3 type face, `--md-sys-typescale-font` (`src/public/m3-tokens.css:263`): the header, Search, Create Poll, the Tab Bar, card text, results, buttons and labels; the card title (`--crowdpoll-card-title-font`, 450) and subtitle (`--crowdpoll-card-subtitle-font`, 250), `m3-tokens.css:269`, `:272` |
| Roboto | 400–700 | 400, 500, 600, 700 | the page default (`html,body` in `src/public/pollCard.css:32` and `src/public/tabs.css:26`), so whatever no M3 rule sets: the footer, the legal pages (`/privacy`, `/terms`) with their headings, the card-shell hints and subtitles on `/login` and the account pages, the primary button there (`pollCard.css:364`); and by token, the signed-in user name (`--crowdpoll-user-name-font`, `m3-tokens.css:267`) and the Google sign-in button (`--crowdpoll-google-button-font`, `:265`) |
| Source Serif 4 | 200–900 | 350 | a poll's notes, on the card and maximized (`--crowdpoll-notes-font`, `m3-tokens.css:276`, read at `src/public/pollCard-m3.css:410`, `:546`); loaded only on pages that show notes |

- Also seen: the browser's own `monospace` for `code` on the legal pages, a system face, not a committed font;
  and the system fallbacks after each family (`system-ui`, `Segoe UI`, `Georgia`, `sans-serif`, `serif`), used only if a `woff2` fails to load.
- `--crowdpoll-menu-font` (Roboto, `m3-tokens.css:285`) is defined but no rule reads it yet.
- Many production rules in `src/public/site.css` and `src/public/pollCard.css` still name `'Roboto'`;
  most are overridden by an M3 sheet (Edge shows those elements in Oswald), so the Roboto that remains comes from the page default above.
  To move one of those to Oswald, give it `font-family:var(--md-sys-typescale-font)` in its M3 sheet.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 12:25;
answered, no code, test or artifact changed.  

| Font | Set by | File and line |
|---|---|---|
| Oswald | `--md-sys-typescale-font`, `--crowdpoll-card-title-font`, `--crowdpoll-card-subtitle-font` | `src/public/m3-tokens.css:263`, `:269`, `:272` |
| Roboto | the page default; `--crowdpoll-user-name-font`, `--crowdpoll-google-button-font` | `src/public/pollCard.css:32`, `src/public/tabs.css:26`; `src/public/m3-tokens.css:267`, `:265` |
| Source Serif 4 | `--crowdpoll-notes-font` | `src/public/m3-tokens.css:276` |
| The files | `@font-face` | `src/public/fonts/fonts.css` |

## TWEAK134 Branding Font Tokens  
[X] Resolved  
[ ] Run Tests  

Great info.

So we have:   
- Oswald	
- Roboto	
- Source Serif 4  

We want to identify:
1. --crowdpoll-branding-title-font as Oswald
2. --crowdpoll-branding-labels-font as Roboto  
3. --crowdpoll-branding-poll-labels-font as Roboto  
4. --crowdpoll-branding-article-font as Source Serif 4

We do not want to specifically identify every use of a font:  
--md-sys-typescale-font
--crowdpoll-card-title-font
--crowdpoll-card-subtitle-font
--crowdpoll-user-name-font
--crowdpoll-notes-font

To get started:  
--md-sys-typescale-font = --crowdpoll-branding-title-font
--crowdpoll-card-title-font = --crowdpoll-branding-title-font
--crowdpoll-card-subtitle-font = --crowdpoll-branding-title-font
--crowdpoll-user-name-font = --crowdpoll-branding-labels-font
--crowdpoll-notes-font = --crowdpoll-branding-article-font

This one should remain to be uniquely defined so that the Google button always uses the specified font stack, independent of other font settings.
  --crowdpoll-google-button-font:'Roboto', system-ui, -apple-system, "Segoe UI", sans-serif;

After this is done, we will begin assigning all the text elements in the application to use 
the appropriate branding fonts defined above.
That will be done in a subsequent TWEAK.

### RECOMMENDATION

In `src/public/m3-tokens.css`, at the top of the type scale's `:root`, four branding tokens become the only font stacks the site names:
- `--crowdpoll-branding-title-font`: Oswald, with today's `--md-sys-typescale-font` fallbacks (`system-ui, -apple-system, "Segoe UI", sans-serif`);
- `--crowdpoll-branding-labels-font` and `--crowdpoll-branding-poll-labels-font`: Roboto, with the same fallbacks;
- `--crowdpoll-branding-article-font`: Source Serif 4, `Georgia, serif`.

The five font tokens take them, as the tweak asks:
- `--md-sys-typescale-font`, `--crowdpoll-card-title-font`, `--crowdpoll-card-subtitle-font` = `var(--crowdpoll-branding-title-font)`;
- `--crowdpoll-user-name-font` = `var(--crowdpoll-branding-labels-font)`;
- `--crowdpoll-notes-font` = `var(--crowdpoll-branding-article-font)`.

`--crowdpoll-google-button-font` keeps its own Roboto stack, so the Google button stays as it is whatever the branding fonts are set to.  
Nothing on screen changes: each token resolves to the family it has today.  

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 12:51.  

| Change | File and line | What to edit |
|---|---|---|
| The four branding fonts | `src/public/m3-tokens.css:265-268` | each one's font stack |
| The M3 type face (header, Tab Bar, cards, buttons) | `src/public/m3-tokens.css:270` | `--md-sys-typescale-font:var(--crowdpoll-branding-title-font);` |
| Google's sign-in button, its own stack | `src/public/m3-tokens.css:273` | `--crowdpoll-google-button-font` |
| The user name | `src/public/m3-tokens.css:275` | `--crowdpoll-user-name-font` |
| A card's title and subtitle | `src/public/m3-tokens.css:277`, `:280` | `--crowdpoll-card-title-font`, `--crowdpoll-card-subtitle-font` |
| A poll's notes | `src/public/m3-tokens.css:284` | `--crowdpoll-notes-font` |

- `--crowdpoll-branding-poll-labels-font` is defined but no token or rule reads it yet;
  the next tweak assigns the text elements.
- `--crowdpoll-menu-font` (`m3-tokens.css:293`, `'Roboto', sans-serif`, read by no rule) was not in the tweak's list, so it is unchanged;
  it could take `var(--crowdpoll-branding-labels-font)` then.
- The page default Roboto (`src/public/pollCard.css:32`, `src/public/tabs.css:26`) and the production rules that name `'Roboto'` are unchanged, as the tweak leaves the elements to the next tweak.
- Tests (written, not run): `tests/m3-assets.test.ts` (a new test for the branding fonts and the tokens built from them; the card, type-face and notes tests follow the `var()` values);
  `tests/phone-sheets.test.ts` (the user-name token).
- Docs: `tasks.md` T145;
  no `COLOR-CONTRAST.md` entry, as no colour changed.
- Edge: the home page at 1280 px and `/login` at 480 px render the same families and weights on the same elements as before;
  `tsc --noEmit` is clean, `m3-tokens.css` parses.

## TWEAK135 List Every Font Definition  
[X] Resolved  
[ ] Run Tests  

Even though it is going to quite a long list,  
please provide a list of every place where a font is defined.  
Then I will decide which of the 4 branding fonts to apply to each text element.  
```
1. --crowdpoll-branding-title-font as Oswald
2. --crowdpoll-branding-labels-font as Roboto  
3. --crowdpoll-branding-poll-labels-font as Roboto  
4. --crowdpoll-branding-article-font as Source Serif 4
```

### RECOMMENDATION

The tweak asks for a list, so the recommendation is the list;
no code changes.  
Write 1, 2, 3 or 4 in the Branding column of each row (1 title / Oswald, 2 labels / Roboto, 3 poll labels / Roboto, 4 article / Source Serif 4), and a later tweak applies them.  

Found by reading every `font-family` and `font` declaration in `src/public` (vendor and `@font-face` excluded; the 12 `font:inherit` lines take their parent's font and are left out);
no HTML, script or SVG sets a font.  
Line numbers are as of 2026-11-27 13:07.  

**A. The font tokens** (`src/public/m3-tokens.css`)

| # | Line | Token | Today | Branding |
|---|---|---|---|---|
| A1 | 270 | `--md-sys-typescale-font`, the M3 type face (every `var(--md-sys-typescale-font)` in B) | 1 title |  |
| A2 | 275 | `--crowdpoll-user-name-font`, the signed-in user name | 2 labels |  |
| A3 | 277 | `--crowdpoll-card-title-font`, a poll card's title | 1 title |  |
| A4 | 280 | `--crowdpoll-card-subtitle-font`, a poll card's subtitle | 1 title |  |
| A5 | 284 | `--crowdpoll-notes-font`, a poll's notes | 4 article |  |
| A6 | 293 | `--crowdpoll-menu-font`, read by no rule | literal Roboto |  |
| — | 273 | `--crowdpoll-google-button-font`, Google's sign-in button | its own Roboto stack, stays | — |

**B. The M3 sheets**, in effect, all at the token named (73 declarations)

| # | Where | Selector | Today | Branding |
|---|---|---|---|---|
| B1 | `add-own-m3.css:28` | `.add-own-input` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B2 | `add-own-m3.css:42` | `.add-own-counter` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B3 | `add-own-m3.css:49` | `.add-own-support` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B4 | `admin-card-m3.css:23` | `.poll-admin-card` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B5 | `admin-card-m3.css:31` | `.poll-admin-card :is(button, input, select, textarea), .actions-menu :is(a, button)` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B6 | `admin-card-m3.css:162` | `.poll-admin-card .wizard-summary .question` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B7 | `admin-card-m3.css:170` | `.poll-admin-card .wizard-summary .subtitle` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B8 | `admin-card-m3.css:650` | `.poll-admin-card .m3-switch::before` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B9 | `admin-card-m3.css:695` | `.poll-admin-card .m3-field-input` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B10 | `admin-card-m3.css:800` | `.poll-admin-card .notes-editor-actions button, .poll-admin-card .notes-editor-mark` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B11 | `admin-card-m3.css:831` | `.poll-admin-card .notes-editor-text` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B12 | `admin-card-m3.css:893` | `.poll-admin-card .m3-datetime` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B13 | `admin-search-m3.css:8` | `.admin-search` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B14 | `admin-search-m3.css:12` | `.admin-search :is(button, input, select)` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B15 | `admin-search-m3.css:275` | `.admin-search-notice` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B16 | `admin-search-m3.css:305` | `.admin-search-toggle` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B17 | `admin-search-m3.css:369` | `.admin-result-row` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B18 | `card-shell-m3.css:10` | `.card-shell-body, .card-shell-face .card-shell-status` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B19 | `card-shell-m3.css:41` | `.card-shell-body input:is([type="text"], [type="email"]):not(.profile-current)` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B20 | `card-shell-m3.css:103` | `.profile-snackbar` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B21 | `card-shell-m3.css:126` | `.card-shell-body label.checkbox` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B22 | `card-shell-m3.css:232` | `.card-shell-body .oauth-button` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B23 | `card-shell-m3.css:247` | `.card-shell-body .oauth-google` | Roboto (`--crowdpoll-google-button-font`, its own stack; stays) |  |
| B24 | `card-shell-m3.css:350` | `.card-shell-signin .card-shell-foot` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B25 | `discard-dialog-m3.css:6` | `.modal-headline` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B26 | `discard-dialog-m3.css:25` | `.modal .modal-action` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B27 | `empty-tab-line-m3.css:11` | `.tab-empty` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B28 | `header-tab-bar-m3.css:18` | `.site-header, .tab-bar-wrap, .tab-notice, #cookie-banner, .header-search input, .header-nav-link, .btn-header-ghost, .btn-header-primary, .header-user, .search-kbd` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B29 | `header-tab-bar-m3.css:45` | `.tab-bar .tab` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B30 | `header-tab-bar-m3.css:244` | `#header-username` | Roboto (via `--crowdpoll-user-name-font` → labels) |  |
| B31 | `header-tab-bar-m3.css:300` | `.avatar-menu a, .avatar-menu button` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B32 | `human-check-m3.css:9` | `.human-check-card .card-shell-body` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B33 | `line-graph-m3.css:14` | `.line-graph-title` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B34 | `line-graph-m3.css:25` | `.line-graph-subtitle` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B35 | `line-graph-m3.css:34` | `.line-graph-note` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B36 | `line-graph-m3.css:47` | `.line-graph-readout` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B37 | `line-graph-m3.css:69` | `.line-graph-legend` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B38 | `line-graph-m3.css:144` | `.line-graph-show-all` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B39 | `line-graph-m3.css:161` | `.line-graph-svg text` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B40 | `line-graph-m3.css:232` | `.line-graph-segment` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B41 | `live-idle-prompt-m3.css:18` | `.live-idle-text` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B42 | `live-idle-prompt-m3.css:41` | `.live-idle-prompt .tab-refresh` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B43 | `phone-card-m3.css:102` | `@media (max-width: 640px) » .card-face .more-row, .card-face .show-all-row` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B44 | `phone-card-m3.css:219` | `@media (max-width: 640px) » .extras-tab` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B45 | `phone-card-m3.css:266` | `@media (max-width: 640px) » .vote-bar` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B46 | `phone-card-m3.css:310` | `@media (max-width: 640px) » .vote-bar .vote-bar-submit` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B47 | `pollCard-m3.css:11` | `.card-face .question` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B48 | `pollCard-m3.css:21` | `.card-viewport:not(.card-shell-viewport) .card-face .question` | Oswald (via `--crowdpoll-card-title-font` → title) |  |
| B49 | `pollCard-m3.css:26` | `.card-face .subtitle` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B50 | `pollCard-m3.css:34` | `.card-viewport:not(.card-shell-viewport) .card-face .subtitle` | Oswald (via `--crowdpoll-card-subtitle-font` → title) |  |
| B51 | `pollCard-m3.css:51` | `.card-face .result-label, .card-face .result-pct, .card-face .vote-label` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B52 | `pollCard-m3.css:75` | `.card-face .btn-vote` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B53 | `pollCard-m3.css:125` | `.card-face .multi-help` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B54 | `pollCard-m3.css:180` | `.card-face .live-link` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B55 | `pollCard-m3.css:261` | `.card-face .poll-totals, .card-face .poll-voted, .card-face .poll-anonymous, .card-face .poll-listed-because, .card-face .poll-ballot-rules, .card-face .poll-closed-message, .card-face .poll-editing-message, .card-face .poll-state-message, .card-face .poll-blocked-message` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B56 | `pollCard-m3.css:283` | `.card-face .poll-vote-error` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B57 | `pollCard-m3.css:372` | `@media not all and (max-width: 640px) » .card-face .more-row, .card-face .show-all-row` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B58 | `pollCard-m3.css:410` | `.card-face .poll-notes` | Source Serif 4 (via `--crowdpoll-notes-font` → article) |  |
| B59 | `pollCard-m3.css:459` | `.card-face .poll-notes-more` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B60 | `pollCard-m3.css:532` | `.maximized-space-right` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B61 | `pollCard-m3.css:546` | `.maximized-notes` | Source Serif 4 (via `--crowdpoll-notes-font` → article) |  |
| B62 | `pollCard-m3.css:575` | `@media (hover:hover) » .card-flip:not(.maximized-card-flip) .card-face:hover .maximize-hint` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B63 | `profile-editor-m3.css:20` | `.card-shell-body .card-shell-group input.profile-current, .card-shell-body .card-shell-group input.profile-current:focus, .card-shell-body .card-shell-group input.profile-current:focus-visible` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B64 | `single-column-m3.css:94` | `@media (max-width: 900px) » #tabBar .tab-more` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B65 | `single-column-m3.css:178` | `@media (max-width: 900px) » .tab-menu-item` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B66 | `site-settings-m3.css:31` | `.card-shell-body .settings-group label` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B67 | `snackbar-m3.css:21` | `.m3-snackbar` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B68 | `tabs-modal-m3.css:23` | `.modal-text` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B69 | `tabs-modal-m3.css:43` | `.modal .modal-ok` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B70 | `tooltip-m3.css:16` | `.m3-tooltip` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B71 | `who-voted-m3.css:17` | `.who-voted-heading` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B72 | `who-voted-m3.css:54` | `.who-voted-segment` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B73 | `who-voted-m3.css:102` | `.who-voted-table` | Oswald (via `--md-sys-typescale-font` → title) |  |

**C. The production sheets**, older rules naming a family directly (26 declarations);
most are overridden by a B rule, which decides those elements, so only the rows marked in effect still show.

| # | Where | Selector | Today | Status | Branding |
|---|---|---|---|---|---|
| C1 | `pollCard.css:32` | `html,body` | Roboto (literal: `'Roboto', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`) | in effect: the page default, for any text no rule sets |  |
| C2 | `pollCard.css:212` | `.result-label` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:51` |  |
| C3 | `pollCard.css:232` | `.result-pct` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:51` |  |
| C4 | `pollCard.css:263` | `.question` | Oswald (literal: `'Oswald', sans-serif`) | overridden by `pollCard-m3.css:11`, `:21` |  |
| C5 | `pollCard.css:274` | `.subtitle` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `pollCard-m3.css:26`, `:34` |  |
| C6 | `pollCard.css:346` | `.vote-label` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:51` |  |
| C7 | `pollCard.css:364` | `.btn-primary` | Roboto (literal: `'Roboto', sans-serif`) | in effect off the poll cards: the primary button on `/login` and the account pages (Roboto 600) |  |
| C8 | `pollCard.css:400` | `.live-link` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `pollCard-m3.css:180` |  |
| C9 | `pollCard.css:492` | `.live-results-title` | Oswald (literal: `'Oswald', sans-serif`) | unused: no page has `.live-results-title` |  |
| C10 | `site.css:62` | `.header-nav-link` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |  |
| C11 | `site.css:120` | `.header-search input` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |  |
| C12 | `site.css:157` | `.search-kbd` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |  |
| C13 | `site.css:178` | `.btn-header-primary` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |  |
| C14 | `site.css:193` | `.btn-header-ghost` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |  |
| C15 | `site.css:247` | `.poll-totals` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |  |
| C16 | `site.css:267` | `.poll-voted, .poll-anonymous, .poll-vote-notice, .poll-listed-because, .poll-ballot-rules` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |  |
| C17 | `site.css:327` | `.poll-closed-message` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |  |
| C18 | `site.css:345` | `.poll-editing-message, .poll-state-message` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |  |
| C19 | `site.css:387` | `.header-user` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |  |
| C20 | `site.css:437` | `#cookie-banner` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |  |
| C21 | `site.css:455` | `.poll-blocked-message` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |  |
| C22 | `site.css:469` | `.poll-vote-error` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:283` |  |
| C23 | `site.css:546` | `.card-shell-status` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `card-shell-m3.css:10` |  |
| C24 | `site.css:557` | `.card-shell-hint` | Roboto (literal: `'Roboto', sans-serif`) | in effect: the hints on `/login` and the account pages (Roboto) |  |
| C25 | `styles.css:14` | `body` | system-ui (literal: `system-ui, -apple-system, "Segoe UI", sans-serif`) | `/admin` only, beneath the page default |  |
| C26 | `tabs.css:26` | `html,body` | Roboto (literal: `'Roboto', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`) | in effect: the page default (same as `pollCard.css:32`) |  |

**D. Text with no rule of its own**, shown in the page default (C rows `pollCard.css:32` / `tabs.css:26`), seen in Edge:

| # | Text | Today | Branding |
|---|---|---|---|
| D1 | the footer (`.site-footer`, `src/public/footer-m3.css`) | Roboto 400 |  |
| D2 | the legal pages' text, headings and tables (`/privacy`, `/terms`, `src/public/legal-m3.css`) | Roboto 400, 700 |  |
| D3 | the sign-in and account cards' subtitle lines (`.card-shell-subtitle-line`, `.card-shell-subtitle-note`) | Roboto 500 |  |
| D4 | `code` on the legal pages | the browser's monospace |  |

Giving the page default (C1 or its twin) a branding font sets D1–D4 and anything else without a rule in one place.  

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 13:07;
listed, no code, test or artifact changed.  
Next: fill in the Branding column above, then add a tweak asking for it to be applied.  

## TWEAK136 Apply The Branding Fonts  
[X] Resolved  
[ ] Run Tests  

Using this legend:
1. --crowdpoll-branding-title-font as Oswald
2. --crowdpoll-branding-labels-font as Roboto  
3. --crowdpoll-branding-poll-labels-font as Roboto  
4. --crowdpoll-branding-article-font as Source Serif 4

**A. The font tokens** (`src/public/m3-tokens.css`)

| # | Line | Token | Today | Branding |
|---|---|---|---|---|
| A1 | 270 | `--md-sys-typescale-font`, the M3 type face (every `var(--md-sys-typescale-font)` in B) | 1 title |  |
| A2 | 275 | `--crowdpoll-user-name-font`, the signed-in user name | 2 labels |  |
| A3 | 277 | `--crowdpoll-card-title-font`, a poll card's title | 1 title |  |
| A4 | 280 | `--crowdpoll-card-subtitle-font`, a poll card's subtitle | 1 title |  |
| A5 | 284 | `--crowdpoll-notes-font`, a poll's notes | 4 article |  |
| A6 | 293 | `--crowdpoll-menu-font`, read by no rule | literal Roboto |  |
| — | 273 | `--crowdpoll-google-button-font`, Google's sign-in button | its own Roboto stack, stays | — |

**B. The M3 sheets**, in effect, all at the token named (73 declarations)

| # | Where | Selector | Today | Branding |
|---|---|---|---|---|
| B1 | `add-own-m3.css:28` | `.add-own-input` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B2 | `add-own-m3.css:42` | `.add-own-counter` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B3 | `add-own-m3.css:49` | `.add-own-support` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B4 | `admin-card-m3.css:23` | `.poll-admin-card` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B5 | `admin-card-m3.css:31` | `.poll-admin-card :is(button, input, select, textarea), .actions-menu :is(a, button)` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B6 | `admin-card-m3.css:162` | `.poll-admin-card .wizard-summary .question` | Oswald (via `--md-sys-typescale-font` → title) |2 |
| B7 | `admin-card-m3.css:170` | `.poll-admin-card .wizard-summary .subtitle` | Oswald (via `--md-sys-typescale-font` → title) |1 |
| B8 | `admin-card-m3.css:650` | `.poll-admin-card .m3-switch::before` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B9 | `admin-card-m3.css:695` | `.poll-admin-card .m3-field-input` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B10 | `admin-card-m3.css:800` | `.poll-admin-card .notes-editor-actions button, .poll-admin-card .notes-editor-mark` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B11 | `admin-card-m3.css:831` | `.poll-admin-card .notes-editor-text` | Oswald (via `--md-sys-typescale-font` → title) |4  |
| B12 | `admin-card-m3.css:893` | `.poll-admin-card .m3-datetime` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B13 | `admin-search-m3.css:8` | `.admin-search` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B14 | `admin-search-m3.css:12` | `.admin-search :is(button, input, select)` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B15 | `admin-search-m3.css:275` | `.admin-search-notice` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B16 | `admin-search-m3.css:305` | `.admin-search-toggle` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B17 | `admin-search-m3.css:369` | `.admin-result-row` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B18 | `card-shell-m3.css:10` | `.card-shell-body, .card-shell-face .card-shell-status` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B19 | `card-shell-m3.css:41` | `.card-shell-body input:is([type="text"], [type="email"]):not(.profile-current)` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B20 | `card-shell-m3.css:103` | `.profile-snackbar` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B21 | `card-shell-m3.css:126` | `.card-shell-body label.checkbox` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B22 | `card-shell-m3.css:232` | `.card-shell-body .oauth-button` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B23 | `card-shell-m3.css:247` | `.card-shell-body .oauth-google` | Roboto (`--crowdpoll-google-button-font`, its own stack; stays) |2  |
| B24 | `card-shell-m3.css:350` | `.card-shell-signin .card-shell-foot` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B25 | `discard-dialog-m3.css:6` | `.modal-headline` | Oswald (via `--md-sys-typescale-font` → title) |1 |
| B26 | `discard-dialog-m3.css:25` | `.modal .modal-action` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B27 | `empty-tab-line-m3.css:11` | `.tab-empty` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B28 | `header-tab-bar-m3.css:18` | `.site-header, .tab-bar-wrap, .tab-notice, #cookie-banner, .header-search input, .header-nav-link, .btn-header-ghost, .btn-header-primary, .header-user, .search-kbd` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B29 | `header-tab-bar-m3.css:45` | `.tab-bar .tab` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B30 | `header-tab-bar-m3.css:244` | `#header-username` | Roboto (via `--crowdpoll-user-name-font` → labels) |2  |
| B31 | `header-tab-bar-m3.css:300` | `.avatar-menu a, .avatar-menu button` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B32 | `human-check-m3.css:9` | `.human-check-card .card-shell-body` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B33 | `line-graph-m3.css:14` | `.line-graph-title` | Oswald (via `--md-sys-typescale-font` → title) |  |
| B34 | `line-graph-m3.css:25` | `.line-graph-subtitle` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B35 | `line-graph-m3.css:34` | `.line-graph-note` | Oswald (via `--md-sys-typescale-font` → title) |4  |
| B36 | `line-graph-m3.css:47` | `.line-graph-readout` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B37 | `line-graph-m3.css:69` | `.line-graph-legend` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B38 | `line-graph-m3.css:144` | `.line-graph-show-all` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B39 | `line-graph-m3.css:161` | `.line-graph-svg text` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B40 | `line-graph-m3.css:232` | `.line-graph-segment` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B41 | `live-idle-prompt-m3.css:18` | `.live-idle-text` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B42 | `live-idle-prompt-m3.css:41` | `.live-idle-prompt .tab-refresh` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B43 | `phone-card-m3.css:102` | `@media (max-width: 640px) » .card-face .more-row, .card-face .show-all-row` | Oswald (via `--md-sys-typescale-font` → title) |3  |
| B44 | `phone-card-m3.css:219` | `@media (max-width: 640px) » .extras-tab` | Oswald (via `--md-sys-typescale-font` → title) |3  |
| B45 | `phone-card-m3.css:266` | `@media (max-width: 640px) » .vote-bar` | Oswald (via `--md-sys-typescale-font` → title) |3  |
| B46 | `phone-card-m3.css:310` | `@media (max-width: 640px) » .vote-bar .vote-bar-submit` | Oswald (via `--md-sys-typescale-font` → title) |3  |
| B47 | `pollCard-m3.css:11` | `.card-face .question` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B48 | `pollCard-m3.css:21` | `.card-viewport:not(.card-shell-viewport) .card-face .question` | Oswald (via `--crowdpoll-card-title-font` → title) |1  |
| B49 | `pollCard-m3.css:26` | `.card-face .subtitle` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B50 | `pollCard-m3.css:34` | `.card-viewport:not(.card-shell-viewport) .card-face .subtitle` | Oswald (via `--crowdpoll-card-subtitle-font` → title) |1  |
| B51 | `pollCard-m3.css:51` | `.card-face .result-label, .card-face .result-pct, .card-face .vote-label` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B52 | `pollCard-m3.css:75` | `.card-face .btn-vote` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B53 | `pollCard-m3.css:125` | `.card-face .multi-help` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B54 | `pollCard-m3.css:180` | `.card-face .live-link` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B55 | `pollCard-m3.css:261` | `.card-face .poll-totals, .card-face .poll-voted, .card-face .poll-anonymous, .card-face .poll-listed-because, .card-face .poll-ballot-rules, .card-face .poll-closed-message, .card-face .poll-editing-message, .card-face .poll-state-message, .card-face .poll-blocked-message` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B56 | `pollCard-m3.css:283` | `.card-face .poll-vote-error` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B57 | `pollCard-m3.css:372` | `@media not all and (max-width: 640px) » .card-face .more-row, .card-face .show-all-row` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B58 | `pollCard-m3.css:410` | `.card-face .poll-notes` | Source Serif 4 (via `--crowdpoll-notes-font` → article) |4  |
| B59 | `pollCard-m3.css:459` | `.card-face .poll-notes-more` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B60 | `pollCard-m3.css:532` | `.maximized-space-right` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B61 | `pollCard-m3.css:546` | `.maximized-notes` | Source Serif 4 (via `--crowdpoll-notes-font` → article) |4  |
| B62 | `pollCard-m3.css:575` | `@media (hover:hover) » .card-flip:not(.maximized-card-flip) .card-face:hover .maximize-hint` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B63 | `profile-editor-m3.css:20` | `.card-shell-body .card-shell-group input.profile-current, .card-shell-body .card-shell-group input.profile-current:focus, .card-shell-body .card-shell-group input.profile-current:focus-visible` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B64 | `single-column-m3.css:94` | `@media (max-width: 900px) » #tabBar .tab-more` | Oswald (via `--md-sys-typescale-font` → title) |1 |
| B65 | `single-column-m3.css:178` | `@media (max-width: 900px) » .tab-menu-item` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B66 | `site-settings-m3.css:31` | `.card-shell-body .settings-group label` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B67 | `snackbar-m3.css:21` | `.m3-snackbar` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B68 | `tabs-modal-m3.css:23` | `.modal-text` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B69 | `tabs-modal-m3.css:43` | `.modal .modal-ok` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B70 | `tooltip-m3.css:16` | `.m3-tooltip` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B71 | `who-voted-m3.css:17` | `.who-voted-heading` | Oswald (via `--md-sys-typescale-font` → title) |1  |
| B72 | `who-voted-m3.css:54` | `.who-voted-segment` | Oswald (via `--md-sys-typescale-font` → title) |2  |
| B73 | `who-voted-m3.css:102` | `.who-voted-table` | Oswald (via `--md-sys-typescale-font` → title) |2  |

**C. The production sheets**, older rules naming a family directly (26 declarations);
most are overridden by a B rule, which decides those elements, so only the rows marked in effect still show.

| # | Where | Selector | Today | Status | Branding |
|---|---|---|---|---|---|
| C1 | `pollCard.css:32` | `html,body` | Roboto (literal: `'Roboto', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`) | in effect: the page default, for any text no rule sets |1  |
| C2 | `pollCard.css:212` | `.result-label` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:51` |3  |
| C3 | `pollCard.css:232` | `.result-pct` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:51` |3  |
| C4 | `pollCard.css:263` | `.question` | Oswald (literal: `'Oswald', sans-serif`) | overridden by `pollCard-m3.css:11`, `:21` |1  |
| C5 | `pollCard.css:274` | `.subtitle` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `pollCard-m3.css:26`, `:34` |1  |
| C6 | `pollCard.css:346` | `.vote-label` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:51` |1  |
| C7 | `pollCard.css:364` | `.btn-primary` | Roboto (literal: `'Roboto', sans-serif`) | in effect off the poll cards: the primary button on `/login` and the account pages (Roboto 600) |2  |
| C8 | `pollCard.css:400` | `.live-link` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `pollCard-m3.css:180` |2  |
| C9 | `pollCard.css:492` | `.live-results-title` | Oswald (literal: `'Oswald', sans-serif`) | unused: no page has `.live-results-title` |2  |
| C10 | `site.css:62` | `.header-nav-link` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |1  |
| C11 | `site.css:120` | `.header-search input` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |2  |
| C12 | `site.css:157` | `.search-kbd` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |2  |
| C13 | `site.css:178` | `.btn-header-primary` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |2  |
| C14 | `site.css:193` | `.btn-header-ghost` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |2  |
| C15 | `site.css:247` | `.poll-totals` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |1  |
| C16 | `site.css:267` | `.poll-voted, .poll-anonymous, .poll-vote-notice, .poll-listed-because, .poll-ballot-rules` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |2  |
| C17 | `site.css:327` | `.poll-closed-message` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |2  |
| C18 | `site.css:345` | `.poll-editing-message, .poll-state-message` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |2  |
| C19 | `site.css:387` | `.header-user` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |1  |
| C20 | `site.css:437` | `#cookie-banner` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `header-tab-bar-m3.css:18` |2  |
| C21 | `site.css:455` | `.poll-blocked-message` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:261` |2  |
| C22 | `site.css:469` | `.poll-vote-error` | Roboto (literal: `'Roboto', sans-serif`) | overridden on cards by `pollCard-m3.css:283` |2  |
| C23 | `site.css:546` | `.card-shell-status` | Roboto (literal: `'Roboto', sans-serif`) | overridden by `card-shell-m3.css:10` |2  |
| C24 | `site.css:557` | `.card-shell-hint` | Roboto (literal: `'Roboto', sans-serif`) | in effect: the hints on `/login` and the account pages (Roboto) |2  |
| C25 | `styles.css:14` | `body` | system-ui (literal: `system-ui, -apple-system, "Segoe UI", sans-serif`) | `/admin` only, beneath the page default |2  |
| C26 | `tabs.css:26` | `html,body` | Roboto (literal: `'Roboto', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`) | in effect: the page default (same as `pollCard.css:32`) |2  |

**D. Text with no rule of its own**, shown in the page default (C rows `pollCard.css:32` / `tabs.css:26`), seen in Edge:

| # | Text | Today | Branding |
|---|---|---|---|
| D1 | the footer (`.site-footer`, `src/public/footer-m3.css`) | Roboto 400 |2  |
| D2 | the legal pages' text, headings and tables (`/privacy`, `/terms`, `src/public/legal-m3.css`) | Roboto 400, 700 |2  |
| D3 | the sign-in and account cards' subtitle lines (`.card-shell-subtitle-line`, `.card-shell-subtitle-note`) | Roboto 500 |1  |
| D4 | `code` on the legal pages | the browser's monospace |will resolve in subsequent TWEAK  |

Giving the page default (C1 or its twin) a branding font sets D1–D4 and anything else without a rule in one place.  

### RECOMMENDATION

In both options:
- Each B rule that reads `var(--md-sys-typescale-font)` reads the branding font picked for it instead, e.g. `font-family:var(--crowdpoll-branding-labels-font);` (and in the `font:` shorthands of B8, B9, B12, B67).
- The rules on a specific token keep it, as TWEAK134 set those tokens to the branding fonts and the picks agree:
  B30 user name (2), B48 and B50 card title and subtitle (1), B58 and B61 notes (4).
- B23, the Google button: marked 2, but it keeps `--crowdpoll-google-button-font`, its own Roboto stack, as TWEAK134 asked;
  it shows Roboto either way.
- B33, the line graph's title, has no pick: it stays on the title font (1), as today.
- The C rules' literal families become the picked branding font, e.g. `.result-label{ font-family:var(--crowdpoll-branding-poll-labels-font); }`.
- The page default: C1 (`pollCard.css:32`) is the one in effect on every page, since all 12 pages load `pollCard.css` after `tabs.css`;
  C26 (`tabs.css:26`, picked 2) and C25 (`styles.css:14`, `/admin`, picked 2) are written as picked, but C1 hides them.
  With C1 at 1 (Oswald), D3 (the sign-in cards' subtitle lines, picked 1) follows it;
  the footer (D1) and the legal pages (D2), picked 2, get rules of their own in `footer-m3.css` and `legal-m3.css`.
- D4 (`code`) is left for the later tweak, as noted.
- The A tokens are not changed (no picks);
  `--md-sys-typescale-font` is then read by no rule, but stays defined.
- Tests: the font tests in `tests/m3-assets.test.ts` and `tests/phone-sheets.test.ts` follow the new values;
  `tasks.md` T146.

The options differ in what happens where a C row's pick differs from the B rule that decides the same element today (the C rule is overridden, so its pick alone would not show):

| Element | C row, pick | B rule in effect, pick |
|---|---|---|
| the header Search field, the `/` key hint, Create Poll, the ghost buttons, the cookie banner | C11, C12, C13, C14, C20: 2 | B28: 1 |
| a result's label and percentage | C2, C3: 3 | B51: 2 |
| a vote option's label | C6: 1 | B51: 2 |
| a poll's totals line | C15: 1 | B55: 2 |

- **A** _(recommended)_: the per-element pick wins:
  the B group rules are split so each element shows its C pick;
  B28 becomes two rules (the header, Tab Bar, notices, nav links and user at 1;
  Search, the key hint, the buttons and the cookie banner at 2), B51 three (results 3, vote label 1), B55 two (totals 1, the rest 2).
  - Pros: every row's pick is what shows;
    the result labels use the poll-labels font, which reads as what it is for.
  - Cons: three group rules become seven;
    the header's Search and Create Poll move from Oswald to Roboto.
- **B**: the B rule wins:
  the elements keep the B rule's pick, and the differing C rows are written as picked but stay hidden.
  - Pros: fewer rules;
    the header stays all Oswald.
  - Cons: those C picks never show, and the sheets disagree with each other.

Type or Say "tweak a" or "tweak b".  

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer ("tweak a"), 2026-11-27 15:07: where a C row's pick differs from the B rule deciding the same element, the C pick shows.  

- 67 B declarations now read the branding font picked for them in place of `var(--md-sys-typescale-font)`;
  B23 (Google), B30 (user name), B48 and B50 (card title and subtitle), B58 and B61 (notes) keep their tokens, which already resolve to their picks;
  B33 (line graph title, no pick) took the title font.
- The 26 C declarations name their picked branding font in place of a literal family.
- No sheet now names `'Oswald'`, `'Roboto'` or `'Source Serif 4'`, or reads `--md-sys-typescale-font`;
  only `m3-tokens.css` does (the branding tokens and the Google button's stack).
- D4 (`code`) is left for a later tweak.

| Change | File and line | What to edit |
|---|---|---|
| The header, Tab Bar, notices, nav links, user (1) | `src/public/header-tab-bar-m3.css:8-14` | its `font-family` |
| Search, the `/` key hint, the header buttons (Create Poll), the cookie banner (2) | `src/public/header-tab-bar-m3.css:15-21` | its `font-family` |
| A result's label and percentage (3), with the vote label | `src/public/pollCard-m3.css:48-54` | its `font-family` |
| A vote option's label (1) | `src/public/pollCard-m3.css:55` | its `font-family` |
| A poll's totals line (1) | `src/public/pollCard-m3.css:268` | its `font-family` |
| The page default, for text no rule sets (1) | `src/public/pollCard.css:32` | its `font-family` |
| The footer (2) | `src/public/footer-m3.css`, `.site-footer` | its `font-family` |
| The legal pages (2) | `src/public/legal-m3.css`, `.legal-doc` | its `font-family` |
| Any other row of TWEAK135's list | the row's file and line | its `font-family` (line numbers unchanged, except in `header-tab-bar-m3.css` and `pollCard-m3.css` after the splits) |

- Tests (written, not run): `tests/m3-assets.test.ts`:
  a new test for the split rules, the page default, the footer and legal pages, and that no sheet names a family or reads `--md-sys-typescale-font`;
  the legacy-sans, sign-in title and read-more tests follow the new values.
- Docs: `tasks.md` T146;
  no `COLOR-CONTRAST.md` entry, as no colour changed.
- Edge (home at 1280 and 480 px, `/login` at 480 px, `/privacy`): the Tab Bar, card titles and subtitles, vote labels, the totals line, sign-in titles and card subtitle lines in Oswald;
  Search, the key hint, the header buttons, result labels and percentages, vote buttons, read more, the footer, the hints and the legal pages in Roboto;
  the notes in Source Serif 4.
- `tsc --noEmit` is clean;
  every changed sheet parses.

## TWEAK137 Mono Branding Font  
[X] Resolved  
[ ] Run Tests  

I want to name the monospaced font specifically and give it a token so that other text on the site can use it.  
Call the token:  
--crowdpoll-branding-mono-font  

The font we are going to use is `'Roboto Mono'   

For now, the only element that will be to this is the code blocks on the legal pages   

### RECOMMENDATION

1. Commit Roboto Mono like the other three:
   its latin and latin-ext `woff2` (variable, weights 100–700) and its licence `OFL-roboto-mono.txt` under `src/public/fonts/`, with two `@font-face` rules in `fonts.css`, so no page asks another origin for it.
2. `--crowdpoll-branding-mono-font:'Roboto Mono', ui-monospace, Consolas, monospace;` beside the other branding fonts in `src/public/m3-tokens.css`.
3. The legal pages' `code` reads it: `.legal-doc code{ font-family:var(--crowdpoll-branding-mono-font); }` in `src/public/legal-m3.css`.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 15:40.  

| Change | File and line | What to edit |
|---|---|---|
| The mono font stack | `src/public/m3-tokens.css:270` | `--crowdpoll-branding-mono-font` |
| The legal pages' code | `src/public/legal-m3.css`, `.legal-doc code` | its `font-family` |
| The font files | `src/public/fonts/fonts.css` (last two `@font-face`), `roboto-mono-latin.woff2`, `roboto-mono-latin-ext.woff2`, `OFL-roboto-mono.txt` | — |

- Other text uses it by `font-family:var(--crowdpoll-branding-mono-font);`.
- The code now sets at the size of the text around it (14 px on `/privacy`):
  a stack that names a font no longer gets the browser's smaller default size for a bare `monospace`.
- Tests (written, not run): `tests/m3-assets.test.ts` (the token, the two `@font-face` files, the legal pages' rule, and no sheet naming `'Roboto Mono'` itself);
  `tests/no-third-party.test.ts` already checks every file `fonts.css` names is served.
- Docs: `tasks.md` T147;
  no `COLOR-CONTRAST.md` entry, as no colour changed.
- Edge, `/privacy`: the `code` (e.g. `session_token`) renders in Roboto Mono, loaded from `/fonts/`;
  `tsc --noEmit` is clean, the three sheets parse.

## TWEAK138 Poll Card Title Section Background  
[X] Resolved  
[ ] Run Tests  

How do I set the background of the part of the Poll Card that is above the divider line,  
as shown in the screenshot below:  
![alt text](image-52.png)

### RECOMMENDATION

The tweak is a question, so the recommendation is the answer;
no code changes.  

- The part above the divider is `.question-wrap` (the title, subtitle and the three icons), and the divider is its `border-bottom`:
  `src/public/pollCard-m3.css:42-46`.
  It already reaches across the card (its `margin:0 -22px` undoes the face's 22 px side padding), but not up to the top: the face's 18 px top padding (`src/public/pollCard.css:100`) sits above it.
- A `background` on that rule alone would leave an 18 px white band above it;
  to fill to the card's top edge and round corners, pull it up by the top padding and round its top corners to the face's inner radius (20 px less the 1 px border):

```css
.card-viewport:not(.card-shell-viewport) .card-face .question-wrap{
  margin:-18px -22px 12px;
  padding:18px 22px 8px;
  border-bottom:2px solid var(--line);
  border-radius:19px 19px 0 0;
  background:var(--card-head-background);
}
```

- Phones (640 px and below) pad the face 20 px on every side (`src/public/phone-m3.css:89-92`), so there the section already sticks out 1 px past the card's border on each side (measured in Edge at 480 px; today only the divider shows it);
  with a background it must match that padding, inside the `@media (max-width: 640px)` of `src/public/phone-card-m3.css`:

```css
  .card-viewport:not(.card-shell-viewport) .card-face .question-wrap{ margin:-20px -20px 12px; padding:20px 20px 8px; }
```

- Define the colour as a token per scheme in `src/public/m3-tokens.css`, e.g. `--card-head-background:#E8F0EB;` in the Light block and a dark one in the Dark block, as the other card colours are;
  `--md-sys-color-on-surface` (the title and subtitle) and the icons' colour on it must keep the Required 4.5:1 and 3:1 of `COLOR-CONTRAST.md`, so it belongs there as a pair.
- Desktop at 1280 px: the section starts 1 px in from the card's edge (inside its border) and 19 px down (1 px border + 18 px padding), so the values above meet the border exactly.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 15:47;
answered, no code, test or artifact changed.  

| Change | File and line | What to edit |
|---|---|---|
| The title section's background, reaching the card's top and corners | `src/public/pollCard-m3.css:42-46` | `margin`, `padding`, `border-radius`, `background` as above |
| The same on phones | `src/public/phone-card-m3.css`, in `@media (max-width: 640px)` | `margin:-20px -20px 12px; padding:20px 20px 8px;` |
| The colour, per scheme | `src/public/m3-tokens.css`, Light and Dark blocks | `--card-head-background` (new) |

## TWEAK139 Define The Card Head Background Token  
[X] Resolved  
[ ] Run Tests  

Maybe I accidentally overwrote the new token.  
I dont see where 
`--card-head-background` is defined.

### RECOMMENDATION

Nothing was overwritten: TWEAK138 only answered the question, and `--card-head-background` was proposed there as a new token, never defined.  
The developer's rule from that answer is in `src/public/pollCard.css` (after `.card-viewport`), and it does not take effect:
`src/public/pollCard-m3.css:42`, the same selector in a sheet loaded later, sets `margin:0 -22px 12px` and `padding:0 22px 8px` over it, so the section would not reach the card's top;
and the token being undefined, its `background` draws nothing.  

1. Define `--card-head-background:var(--paper-raised);` in the Light and Dark blocks of `src/public/m3-tokens.css`, beside `--paper-raised`, so it starts as the card's own colour and nothing changes until it is set.
2. Move the developer's rule, unchanged, into `src/public/pollCard-m3.css`, in place of the rule that overrode it, and take it out of `pollCard.css`.
3. Phones: add the 20 px version in `src/public/phone-card-m3.css` (`margin:-20px -20px 12px; padding:20px 20px 8px;`), which also stops the divider sticking out 1 px past the card's border.
4. `COLOR-CONTRAST.md`: the title and subtitle (`--md-sys-color-on-surface`, 7:1) and the icons (`--crowdpoll-color-control`, 3:1) on `--card-head-background` join the Required pairs, so `tests/color-contrast.test.ts` checks any colour it is given, in both schemes;
   and a Change log entry.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 15:53.  

| Change | File and line | What to edit |
|---|---|---|
| The title section's colour, Light | `src/public/m3-tokens.css:76` | `--card-head-background:var(--paper-raised);`, e.g. `--card-head-background:var(--crowdpoll-green-5-percent);` |
| The title section's colour, Dark | `src/public/m3-tokens.css:151` | `--card-head-background:var(--paper-raised);` |
| Its shape (reaching the card's top and corners) | `src/public/pollCard-m3.css:43-49` | `margin`, `padding`, `border-radius` |
| The same on phones | `src/public/phone-card-m3.css:3` | `margin`, `padding` |

- Tests (written, not run): `tests/m3-assets.test.ts` (the token in both schemes, the rule in `pollCard-m3.css` and on phones, none left in `pollCard.css`);
  `tests/color-contrast.test.ts` reads the two new Required pairs.
- Docs: `COLOR-CONTRAST.md` Required pairs and Change log "a poll card's title section on its own background";
  `tasks.md` T148.
- Edge, with the token set to `#FFD0D0` by script: at 1280 and 480 px the section fills the card from 1 px inside its border at the top and sides down to the divider, its top corners round with the card's (19 px);
  as committed it is the card's white, so the page looks as before.
- `tsc --noEmit` is clean;
  the four sheets parse.

## TWEAK140 Poll Question Line Height From Its Font Size  
[X] Resolved  
[ ] Run Tests  
For a poll question:  
```css
  .question{
    font-family:var(--crowdpoll-branding-title-font);
    font-weight:600;
    font-size:clamp(18px, 1.8vw, 21px);
    line-height:1.2;
    letter-spacing:-0.01em;
    color:var(--md-sys-color-on-surface);
    margin:0;
    overflow-wrap:anywhere;
  }

```

Can the line-height be expressed in terms of the font-size  
even though the font-size is variable using clamp?

### RECOMMENDATION

The tweak is a question, so the recommendation is the answer;
no code changes.  

- Yes, and it already is: a line-height with no unit (`1.2`) is a multiplier of the element's computed font-size, which is the value `clamp()` resolves to at that width;
  at 18 px it is 21.6 px, at 21 px 25.2 px.
  (`1.2em` or `120%` would be worked out once on the parent and inherited as a fixed length;
  the bare number is the one that follows the clamp.)
- The rule in the tweak (`src/public/pollCard.css:263`) is not the one that shows, though:
  `src/public/pollCard-m3.css:10-17` (`.card-face .question`) sets the card's title size and line-height over it:
  `font-size:clamp(18px, 1.8vw, var(--md-sys-typescale-title-large-size));` with `line-height:1.27;`, also unitless, so above phones it already follows the clamp at 1.27 × the size.
- On phones (640 px and below) neither applies: `src/public/phone-card-m3.css:6-9` sets a fixed size and line from the Title Large tokens,
  `font-size:var(--md-sys-typescale-title-large-size); line-height:var(--md-sys-typescale-title-large-line-height);`;
  to make that line-height follow the size too, change it there to a number, e.g. `line-height:1.27;`.
  (The sign-in cards' title on phones, `src/public/phone-m3.css:169-172`, is set the same way.)
- To change the spacing of the card title everywhere above phones, change `line-height:1.27` in `pollCard-m3.css:14`;
  a mix of both is `line-height:calc(1em + 4px)`: the font-size plus a fixed 4 px of leading.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 16:10;
answered, no code, test or artifact changed.  

| Change | File and line | What to edit |
|---|---|---|
| The card title's line-height above phones (follows the clamp) | `src/public/pollCard-m3.css:14` | `line-height:1.27;` |
| The card title on phones (fixed today) | `src/public/phone-card-m3.css:8` | `line-height:var(--md-sys-typescale-title-large-line-height);` → e.g. `line-height:1.27;` |

- Noticed while answering: the developer set `--card-head-background` to `#FFCD50` (Light, `src/public/m3-tokens.css:76`) and `var(--crowdpoll-tan-light)` (Dark, `:151`), also `#FFCD50`.
  In Light, the title (black) on it is 14.10:1 and the icons (`#2C6A46`) 4.33:1, both met;
  in Dark the title is white, 1.49:1 on it, below the Required 7:1, so `tests/color-contrast.test.ts` will fail on that pair until the Dark value is a dark colour.

## TWEAK141 Card Title Line Height And Dark Head Colours  
[X] Resolved  
[ ] Run Tests  

```
  - Above phones: .card-face .question at src/public/pollCard-m3.css:10-17 overrides it with font-size:clamp(18px, 1.8vw, …) and line-height:1.27. That's also unitless, so it already follows the clamp; to change the spacing, edit line 14.
```  
Set the line height for me above phones to 1.0 


```
  A contrast problem with your new card-head colour: you set --card-head-background to #FFCD50 in Light and to var(--crowdpoll-tan-light) in Dark, which is the same #FFCD50.
  - Light: both pass. Black title text on it is 14.10:1, and the green icons are 4.33:1.
  - Dark: the title text is white, only 1.49:1 on it, below the required 7:1. tests/color-contrast.test.ts will fail on that pair until the Dark value is a dark colour.
```

For Dark, set the color of all text in the Poll Card head to black.  
Also in Dar, set the color of icons in the Poll Card head to --crowdpoll-green-100-percent.

### RECOMMENDATION

1. `line-height:1.27` → `line-height:1.0` in `.card-face .question` (`src/public/pollCard-m3.css`), above phones;
   phones keep their Title Large line.
2. Two tokens per scheme in `src/public/m3-tokens.css`, beside `--card-head-background`:
   `--card-head-text` (Light `var(--md-sys-color-on-surface)`, as today; Dark `#000000`) and `--card-head-icon` (Light `var(--md-sys-color-on-surface-variant)`, as today; Dark `var(--crowdpoll-green-100-percent)`).
3. The head's title and subtitle take `--card-head-text`, and its Share, Follow and Maximize icons `--card-head-icon`;
   a Follow that is on keeps `--crowdpoll-color-control`, green 100 % in both schemes already.
4. `COLOR-CONTRAST.md`: the Required pairs become `--card-head-text` (7:1) and `--card-head-icon` (3:1) on `--card-head-background`, plus the Follow that is on (3:1);
   on `#FFCD50` black is 14.10:1 and green 100 % 4.33:1, so both schemes pass;
   a Change log entry.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 16:24.  

| Change | File and line | What to edit |
|---|---|---|
| The card title's line-height above phones | `src/public/pollCard-m3.css:14` | `line-height:1.0;` |
| The head's text and icon colours, Light | `src/public/m3-tokens.css:77-78` | `--card-head-text`, `--card-head-icon` |
| The head's text and icon colours, Dark | `src/public/m3-tokens.css:154-155` | `--card-head-text`, `--card-head-icon` |
| Which elements take them | `src/public/pollCard-m3.css:51-52` | the two `.question-wrap` rules |
| Room kept beside the icons above phones | `src/public/pollCard-m3.css:176-178` | `height:max(1lh, calc(var(--title-icon-size) - 5px))` |

- Added beyond the request: at line-height 1.0 a title line (20 px) is shorter than the icons beside it (their foot 27 px below the title's top), so a long second line ran under them, 7 px deep (Edge, 1280 px, a long title set by script);
  the space the title keeps clear for the icons now reaches their foot above phones, and the second line wraps short of them.
  Phones are unchanged.
- Tests (written, not run): `tests/m3-assets.test.ts` (the tokens in both schemes, the two colour rules, `line-height:1.0`, the icons' room);
  `tests/color-contrast.test.ts` reads the three Required pairs.
- Docs: `COLOR-CONTRAST.md` Required pairs and Change log "a poll card's title section in its own text and icon colours";
  `tasks.md` T149.
- Edge, 1280 px: the title is 20 px on 20 px lines;
  in Light and in Dark the head is `#FFCD50` with the title and subtitle black and the icons `rgb(44, 106, 70)`.
- `tsc --noEmit` is clean;
  the changed sheets and test files parse.

## TWEAK142 Share And Follow Beside The Subtitle  
[X] Resolved  
[ ] Run Tests  

Make these changes...  

Before:
![alt text](image-53.png)  

After:  
![alt text](image-54.png)  

### RECOMMENDATION

1. Maximize stays at the top right, beside the title's first line;
   the room the title keeps clear on that line is Maximize's alone, so the title's later lines run the card's full width.
2. Share and Follow move under the title, to the right end of the subtitle's line and centred on it, Follow outermost (as in image-54.png).
3. The subtitle keeps their width clear, and keeps its line when it is empty, so the icons always have a line of their own;
   on phones an empty subtitle, hidden today, shows when either icon does.
4. CSS only: the card sets `.has-share` and `.has-bookmark` already, and the markup does not change.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 18:46.  

| Change | File and line | What to edit |
|---|---|---|
| The subtitle line the icons centre on | `src/public/pollCard-m3.css:167` | `--subtitle-line` |
| Share and Follow: height and right end | `src/public/pollCard-m3.css:168-169` | `top:calc(...)`, `right:0` |
| Share when Follow shows | `src/public/pollCard-m3.css:170` | `right:calc(var(--title-icon-size) - 4px)` |
| The subtitle's room for the icons | `src/public/pollCard-m3.css:171-172` | `padding-right`, `min-height` |
| Maximize | `src/public/pollCard-m3.css:163` | `right:0` |
| The same on phones (48 px targets) | `src/public/phone-card-m3.css:41-48` | `top`, `right`, `padding-right`, `display` |

- Tests (written, not run): `tests/m3-assets.test.ts` "keeps Maximize beside the card title's first line, and sets Share and Follow at the end of the subtitle's line" replaces the test of the three icons in a row;
  `tests/phone-sheets.test.ts` adds the phone rules.
- Edge, 1280 px, a long title set by script: the title's first line stops short of Maximize, its second and third lines run to the card's edge, and Share and Follow sit on the subtitle's line at the right;
  at 390 px the same, with the phone's 48 px targets.
- Noticed: at 390 px the page is 480 px wide, from `.page{ min-width:480px; }` in `src/public/phone-m3.css:2`;
  not part of this tweak.
- The changed sheets and test files parse.

## TWEAK143 Share And Follow Clear Of Maximize On A One-Line Title  
[X] Resolved  
[ ] Run Tests  

See the red rectangle in:  

![alt text](image-56.png)

### RECOMMENDATION

The red rectangle (image-56.png): a one-line title with no subtitle, where Share and Follow run into Maximize.  

1. Two causes, both from TWEAK142:
   - the title row is one title line tall (20 px at line-height 1.0), shorter than Maximize (32 px), and Share and Follow hang from the row's foot;
   - `--subtitle-line` was set on the title row, which the subtitle (its sibling) cannot read, so an empty subtitle kept no line and the icons ran below the section.
2. While Share or Follow shows, the title row is at least as tall as Maximize: `min-height:var(--title-icon-size)` (40 px on phones, where Maximize's 48 px target sits 8 px up);
   Follow's icon is then 8 px under Maximize's.
3. `--subtitle-line` moves to `.question-wrap`, so an empty subtitle keeps its line.
4. The icons are centred on the subtitle's line, counting its top margin (4 px, 2 px on phones);
   they sat 4 px high.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 18:55.  

| Change | File and line | What to edit |
|---|---|---|
| The title row's height while Share or Follow shows | `src/public/pollCard-m3.css:169` | `min-height:var(--title-icon-size)` |
| The same on phones | `src/public/phone-card-m3.css:46` | `min-height:40px` |
| The subtitle line the icons centre on | `src/public/pollCard-m3.css:168` | `--subtitle-line` on `.question-wrap` |
| Share and Follow's height | `src/public/pollCard-m3.css:171` | `top:calc(100% + 4px + ...)` |
| The same on phones | `src/public/phone-card-m3.css:43` | `top:calc(100% + 2px + ...)` |

- Side effect: a one-line title with a subtitle now has the subtitle 12 px lower (it starts under Maximize, not under the title line), as the United Kingdom card shows in Edge.
- Tests (written, not run): `tests/m3-assets.test.ts` and `tests/phone-sheets.test.ts` check the row's height, the token on the section and the icons' height.
- Edge, a one-line title with no subtitle: at 1280 px Maximize's icon ends at 193 and Follow's starts at 205, centred on the subtitle's line;
  at 390 px Maximize ends at 185 and Follow starts at 195;
  a three-line title is as in TWEAK142.
- The changed sheets and test files parse.

## TWEAK144 Fix The Seven Stale Tests  
[X] Resolved  
[ ] Run Tests  

Begin fixing the recent failing tests:  
```
You asked me to run the full test suite after TWEAK141: 58 failed, but only 7 come from the uncommitted work and 51 were already failing at the last commit. Next, say "fix the 7" to update those stale tests and the tan token.

```

Fix the 7.  

Then let me know which remaining tests are failing and what your recommendation is. 

### RECOMMENDATION

Bring the seven tests the uncommitted work broke up to date, then run the six files they are in.  

1. `tests/m3-assets.test.ts` "paints a poll card's title section…": `--card-head-background` is the light tan in both schemes, not `--paper-raised`.
2. `tests/color-contrast.test.ts` "defines each CrowdPoll tan once…": Light `--card-head-background:#FFCD50` becomes `var(--crowdpoll-tan-light)`, the same colour.
3. `tests/m3-assets.test.ts` "closes the card's title section…" and `tests/client-maximized.test.ts` "centres the top row's Cast button…": the title section's current margin and padding (TWEAK139).
4. `tests/header-fixed-sheet.test.ts` and `tests/m3-assets.test.ts` (the header's glows): `--tab-bar-section-background:var(--crowdpoll-green-20-percent)`, the developer's value.
5. `tests/poll-card-assets.test.ts` "styles the wide more-choices…": the room the title keeps for Maximize above phones joins the one `@media not all and (max-width: 640px)` block, so the sheet has one again.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 19:13.  

| Change | File and line | What to edit |
|---|---|---|
| Light title-section background | `src/public/m3-tokens.css:76` | `var(--crowdpoll-tan-light)` |
| The room kept for Maximize above phones, now in the wide-rows block | `src/public/pollCard-m3.css:368-371` | `height:max(1lh, ...)` |

- Ran `m3-assets`, `color-contrast`, `client-maximized`, `header-fixed-sheet`, `poll-card-assets` and `phone-sheets` (424 tests): the seven pass, and so do the TWEAK142 and TWEAK143 tests;
  20 fail there, all of them already failing at the last commit.
- 51 tests fail in the whole suite, all already failing at the last commit (75e8a83);
  they are listed with a recommendation per group in the report.
- The colour is unchanged, so `COLOR-CONTRAST.md` needs no entry.

## TWEAK145 Accept The TWEAK144 Test Recommendations  
[X] Resolved  
[ ] Run Tests  

Accept all the recommendations from TWEAK144.

### RECOMMENDATION

Done so far (tests written, not run):  

- Group 2, Dark bar text below 7:1: in Dark a track too light for its pale text is darkened in 5% steps of black until the text reaches 7:1 (`src/public/pollCard.js`, `darkBarColorsFor`);
  every result colour then reaches 7.02:1 or more on its track, its track 1.26:1 or more from the card;
  `COLOR-CONTRAST.md` track rule and Change log "Dark tracks darkened for their text".
- Groups 3 and 4, palette and hand-set colours: `bar-palette`, `client-admin-wizard`, `admin-choices-added-since`, `poll-card-assets`, `client-line-colors`, `line-graph-ui`, `client-bar-colours` and two `color-contrast` tests follow the served `darkHex`, the 17-colour palette, the Dark palette's fills and the rule that a colour outside the creator's palette is drawn Automatic.
- `COLOR-CONTRAST.md`: the paragraph saying Dark Yes, No and five others take white text now says they take black, as the code does since the lighter Dark card.
- Group 5: `color-scheme-contrast` resolves `var()`;
  every role pair passes (lowest: on-error on error 4.57:1, outline on surface 3.31:1 in Light).
- Group 6: the icon tests follow the redrawn search icon, the green default avatar and the all-tabs list icon;
  comments in `src/public/app.js` and `src/public/avatar-default.svg` updated to match.
- Group 7: comments removed from `src/public/phone-m3.css`, `src/public/phone-card-m3.css` and `src/public/single-column-m3.css`, no rule changed.
- Group 8: the tests follow the developer's Tab Bar between 641 and 900 px, the page glows at 45% and the two cookie-banner rules.
- Not a problem after all: the 480 px phone page is contract P1, pinned by "keeps the page at least 480px wide".

Still to decide:  

1. Group 1, the Dark control colour.
   It is green 100 % (`#2C6A46`) since commit 1ad85c6, and no single green passes every Dark pair: green 100 % is 1.59:1 on `--paper-raised` (focus outline, green icons, 3 needed) and 2.54:1 on `--poll-notes-background` (Read more, 4.5 needed);
   green 50 % (`#96B5A3`) is 1.41:1 on `--admin-row-alternate`, 2.23:1 on the white Dark cookie banner and 1.49:1 on `--card-head-background`.
2. `tests/phone-sheets.test.ts` "phone-m3.css is one phone-query block holding only tokens" wants type scaled by at least 1;
   the developer's phone user name and tab labels use 0.9, 0.7 and 0.9.
3. Group 9, two behaviours that need a test run to debug:
   Trending's Refresh waits 10 s where Newest waits the published 2 s (`tests/client-listing-refresh.test.ts`; the two tabs' code is the same), and a maximized card closed by choosing another tab still scrolls (`tests/client-maximized.test.ts`).

- **Option A** _(recommended)_:
  1. keep green 100 % as the Dark control (the developer's choice) and give the two dark-card uses (the card's focus outline and green icons, the notes' Read more) a Dark token of green 50 % (7.34:1 on the notes, 4.61:1 on the card);
     the Frozen table records `#2C6A46` / `#FFFFFF`;
  2. let the phone sheet scale type below 1 (the test pins the developer's 0.9 and 0.7);
  3. run the two Group 9 test files to find the causes.
- **Option B**:
  1. return the Dark control to green 50 % with `#00391E` text (the Frozen values), and give the three light-surface uses in Dark (the admin row's focus outline, the cookie banner's button, a Follow that is on in the title section) green 100 %;
  2. raise the phone scales to 1;
  3. as A.

### ACCEPTED RECOMMENDATION

Option A, accepted by "tweak a", 2026-11-27 19:32.  

| Change | File and line | What to edit |
|---|---|---|
| A poll card's control colour, Light and Dark | `src/public/m3-tokens.css:45-46`, `:132-133` | `--crowdpoll-color-control-on-card`, `--crowdpoll-color-on-control-on-card` |
| Where a card takes it, and its title section keeps the head's icon colour | `src/public/pollCard-m3.css:20-21` | `.card-face{ ... }`, `.question-wrap{ ... }` |
| Dark tracks darkened for their text | `src/public/pollCard.js:557` | `darkBarColorsFor` |
| The phone sheet's scales below 1 | `tests/phone-sheets.test.ts` | the `shrunk` list |

- Dark control: green 100 % (`#2C6A46`) with white text stays the control colour;
  inside a poll card it is green 50 % (`#96B5A3`) with `#00391E` text (4.61:1 on the card, 7.34:1 on the notes, its text 5.88:1), and the title section keeps the head's icon colour (4.33:1 on the tan).
  Checked in Edge: Dark card `#96B5A3` / `#00391E`, Read more `rgb(150, 181, 163)`, the page and the title section `#2C6A46`;
  Light unchanged.
  `COLOR-CONTRAST.md`: Frozen colours (`--crowdpoll-color-control` `#2C6A46` / `#FFFFFF` in Dark, and the two card tokens), the two card Required pairs, Change log "the Dark control green 100 %, a poll card's green 50 %";
  `tests/m3-assets.test.ts` "gives a poll card its own control colour…".
- Phone scales: `tests/phone-sheets.test.ts` lists the three scales below 1 (the phone header's user name × 0.9, its nav links × 0.7 on a × 0.9 line);
  any other is still refused.
- Group 9, run:
  - a maximized card closed by choosing another tab is not scrolled;
    the call the test saw is the Tab Bar bringing the chosen tab into view (`src/public/tabs.js:1264`), so the test now ignores tabs, and it passes.
  - Trending's 10 s: the page's first `/api/config` is answered 503 by load shedding (`src/load/shedding.ts`), whose event-loop lag reading covers everything since the server started (migrations, the sweeps the test runs);
    the page then falls back to its defaults (10 s max-age, and the native sign-in method).
    With one request first, the page gets its configuration and the test passes.
    Not changed;
    the fix is in the server (start the lag reading when the server begins serving, or never shed `/api/config`), so it is left for a tweak of its own.
- Tests: only the two Group 9 tests were run;
  the rest are written, not run.

## TWEAK146 Carlito And Economica Labels  
[X] Resolved  
[ ] Run Tests  

I am going to try out two nice looking fonts:  

--crowdpoll-branding-labels-font as Carlito
--crowdpoll-branding-poll-labels-font as Economica

### RECOMMENDATION

1. Commit both from Google Fonts as woff2, as every font here is (no third-party request from a page):
   weights 400 and 700, each in its latin and latin-ext files (`carlito-400-latin.woff2` and so on), with `OFL-carlito.txt` and `OFL-economica.txt`;
   neither family comes in other weights or as a variable font.
2. Eight `@font-face` rules in `src/public/fonts/fonts.css`.
3. `--crowdpoll-branding-labels-font:'Carlito', Calibri, ...` (Carlito is drawn to Calibri's measures, so Calibri is its nearest fallback) and `--crowdpoll-branding-poll-labels-font:'Economica', "Arial Narrow", ...` (a narrow face for a narrow one).

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 19:41.  

| Change | File and line | What to edit |
|---|---|---|
| The labels font | `src/public/m3-tokens.css:280` | `--crowdpoll-branding-labels-font` |
| The poll labels font | `src/public/m3-tokens.css:281` | `--crowdpoll-branding-poll-labels-font` |
| The faces | `src/public/fonts/fonts.css:67-130` | the Carlito and Economica `@font-face` rules |

- Edge, 1280 px: the bar labels and percentages are Economica, the header search and footer Carlito, both loaded from `/fonts/`;
  the card titles stay Oswald, the notes Source Serif 4.
- With 400 and 700 only, a label asking for 500 (the bar labels and percentages) is drawn at 400, lighter than Roboto's 500;
  600 is drawn at 700.
- To go back, set the two tokens to `'Roboto', system-ui, -apple-system, "Segoe UI", sans-serif;` again;
  the font files can stay or go.
- Tests (written, not run): `tests/m3-assets.test.ts` checks the two tokens, both families in `fonts.css`, the eight files, and that no sheet names either family.
- The changed files parse.

## TWEAK147 Site Settings In The Title Font  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

The changes marked in the image below also apply to the "Site Setting" page:  
--crowdpoll-branding-title-font

### CLARIFICATIONS

The image the tweak refers to is not in it, and the spec folder has none newer than `image-56.png`.  

Today the Site Settings page (`/settings`) draws its card title in Title Medium (the title font, Oswald) and its option rows ("Light", "Dark") in `--crowdpoll-branding-labels-font` (Carlito) since TWEAK136 (`src/public/site-settings-m3.css:31`).
Which text should take `--crowdpoll-branding-title-font`?  

- **A**: the option rows, so the whole card is in the title font (one line in `src/public/site-settings-m3.css:31`);
- **B**: something else: add the image (or name the text) to this tweak.

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer ("accept as is"), 2026-11-27 20:01;
no code, test or artifact changed.  

- The Site Settings page keeps its card title in the title font (Title Medium) and its option rows in `--crowdpoll-branding-labels-font` (`src/public/site-settings-m3.css:31`).

## TWEAK148 Profile And Site Settings Title, Labels And Icon  
[X] Resolved  
[ ] Run Tests  

The changes marked in the image below also apply to the "Site Setting" page:  
![alt text](image-57.png)

### RECOMMENDATION

The three changes marked on the Profile card (image-57.png), on the Profile and the Site Settings cards alike, and on no other card (the login cards keep theirs):  

1. "next larger size": the title from Title Large to Headline Small (24 px on 32 px lines; 30 on 40 px on phones), its weight unchanged.
2. `--crowdpoll-branding-title-font`: the field labels (Current User Name, New User Name, Current Email Address, New Email Address) and, on Site Settings, the group label (Color Scheme);
   the values and the Light and Dark rows stay in the labels font (TWEAK147).
3. "Center icon": the avatar (Profile) or the gear (Site Settings) centred across the card on the title row's line, between the title and the close control;
   the space it took under the title goes, so the fields move up, and the close control stays clickable through it.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 20:05.  

| Change | File and line | What to edit |
|---|---|---|
| The title's size | `src/public/card-shell-m3.css:366-369` | `--md-sys-typescale-headline-small-*` |
| The labels' font | `src/public/card-shell-m3.css:370-372` | `font-family` |
| The icon on the title row | `src/public/card-shell-m3.css:373-378` | `--card-shell-title-row-height`, `margin-top`, `justify-content` |
| The title row's height on phones | `src/public/phone-m3.css:163` | `--card-shell-title-row-height:48px` |

- Edge (signed out, so both cards mounted with `CardShell` on `/login` under `main.profile-page` and `main.settings-page`): at 1280 px the title is Oswald 24/32 px, the labels Oswald, and the 48 px icon centred across the card and on the 32 px title row (8 px above and below it);
  at 390 px the title is 30/40 px and the icon on the 48 px row;
  the close control receives a click at its centre.
- Tests (written, not run): `tests/m3-assets.test.ts` "sets the Profile and Site Settings cards' title a size up…".
- The changed files parse.

## TWEAK149 Green Filled Buttons And Black Or White Titles  
[X] Resolved  
[ ] Run Tests  

![alt text](image-58.png)  

### RECOMMENDATION

From image-58.png:  

1. "Every button like this is WHITE on `--crowdpoll-green-100-percent` on the entire site, for both Light and Dark":
   two tokens set once in `:root`, `--crowdpoll-filled-button` (green 100 %) and `--crowdpoll-on-filled-button` (white), 6.45:1, read by every filled button:
   the production `.btn-primary` (`pollCard.css`), a card-shell action (Save User Name, Send Verification Link, Email a login link) and a poll card's Cast;
   disabled and running buttons keep their grey, text buttons their outline, the header's Create Poll its own header colour (already green 100 % and white), the admin page's tan buttons theirs.
2. "Color of all Oswald titles: BLACK on Light, WHITE on Dark": titles and subtitles in the title font take `--md-sys-color-on-surface`:
   the card-shell titles and subtitles (the login cards' were green), the Profile and Site Settings field and group labels (green or grey), a card's subtitle and the poll editor's summary subtitle;
   a poll card's title section keeps black on its tan in both schemes (white would be 1.49:1), and the Tab Bar keeps its tab colours (inactive grey, active green), as tabs are not titles.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 20:28.  

| Change | File and line | What to edit |
|---|---|---|
| The filled button's colours | `src/public/m3-tokens.css:48-49` | `--crowdpoll-filled-button`, `--crowdpoll-on-filled-button` |
| The production filled button | `src/public/pollCard.css:364` | `background`, `color` |
| A poll card's Cast | `src/public/pollCard-m3.css:83-84` | `background`, `color` |
| A card-shell action | `src/public/card-shell-m3.css:66` | `background`, `color` |
| Card-shell titles and subtitles | `src/public/card-shell-m3.css:22` | `color` |
| Profile and Site Settings labels | `src/public/card-shell-m3.css:376` | `color` |
| A card's subtitle | `src/public/pollCard-m3.css:35` | `color` |
| The poll editor's summary subtitle | `src/public/admin-card-m3.css:169-175` | `color` |

- Edge, 1280 px, Light and Dark: Cast and an enabled Email a login link are `rgb(44, 106, 70)` with white text in both;
  the login card's subtitle lines black in Light and white in Dark;
  no text in Oswald on `/` or `/login` is any other colour outside the Tab Bar and a poll card's title section.
  The Profile and Site Settings pages need a session, so their labels were checked through the rules only.
- `COLOR-CONTRAST.md`: Required pair `--crowdpoll-on-filled-button` on `--crowdpoll-filled-button` (4.5, both);
  Change log "filled buttons in green, titles in the text colour".
- Tests (written, not run): `tests/m3-assets.test.ts` "fills every filled button white on green 100 %…" and "draws titles and subtitles in the title font black in Light and white in Dark".
- The changed files parse.

## TWEAK150 Tab Bar Bottom Bevel  
[X] Resolved  
[ ] Run Tests  

Add a bevelled edge to the bottom of the Tab Bar row, as shown in this image:  
![alt text](image-59.png)  

### RECOMMENDATION

The bevel in image-59.png, read from its pixels: 6 px under the Tab Bar row, a dark line fading down to the page (on the Light Tab Bar: 52, 62, 114, 184, 207, 201 grey).  
Drawn as a token like the header row's own bevel, `--tab-bar-bevel`, black at set strengths (0.76, 0.72, 0.48, 0.16, 0.06, 0.08 per pixel row) so it darkens whichever scheme's Tab Bar colour is under it, with `--tab-bar-bevel-height` (6 px);
it takes the place of the Tab Bar's 1 px divider line at the bottom of the row, on every page with a Tab Bar, at every width, in both schemes.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 20:34.  

| Change | File and line | What to edit |
|---|---|---|
| The bevel's shading | `src/public/m3-tokens.css:36` | `--tab-bar-bevel` (one black strength per pixel row) |
| The bevel's height | `src/public/m3-tokens.css:37` | `--tab-bar-bevel-height` |
| Where it is drawn | `src/public/header-fixed-m3.css:27` | `.tab-bar-wrap::after` background |

- Edge, 416 px and 1280 px, Light and Dark: the bevel runs along the bottom of the Tab Bar row, as in the image.
- Tests (written, not run): `tests/m3-assets.test.ts` "draws a 6 px bevel along the bottom of the Tab Bar row…";
  `tests/header-fixed-sheet.test.ts` updated for the new background.
- The changed files parse.

## TWEAK151 Current Value Labels Same Size  
[X] Resolved  
[ ] Run Tests  

![alt text](image-60.png)

### RECOMMENDATION

From image-60.png: "Current User Name" and "Current Email Address" the same size as "New User Name" and "New Email Address".  
The profile editor set the current-value labels in Body Small (12 px on 16 px lines, weight 400);
that rule now sets only their colour, so they take the card's field label size like the new-value labels (14 on 18 px, weight 500; 18 on 25 px on phones).

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 20:38.  

| Change | File and line | What to edit |
|---|---|---|
| The current-value labels' size | `src/public/profile-editor-m3.css:4-7` | add a `font-size` (or other type) back here to set them apart again |
| Every field label's size | `src/public/card-shell-m3.css:30-36` | `font-size`, `line-height`, `font-weight` |

- Edge (signed out, so a Profile card mounted with `CardShell` on `/login`): at 1280 px both labels are Oswald 14/18 px weight 500, at 390 px 18/25 px, black in Light and white in Dark.
- Tests (written, not run): `tests/m3-assets.test.ts` "sets a Profile current value's label the same size as a new value's".
- The changed files parse.

## TWEAK152 Folded Search Like The Avatar  
[X] Resolved  
[ ] Run Tests  

![alt text](image-61.png) 

### RECOMMENDATION

From image-61.png: the header's search, when it folds to its icon (the single-row header too narrow for the field), coloured and sized like the default avatar at the right of the header.  
The avatar is a 32 px circle, white on green 100 % (`#2C6A46`) in both schemes;
the folded search was a 40 px light circle with an outline and a dark 24 px magnifier.  
It is now a 32 px green 100 % circle without an outline and a white 20 px magnifier, in both schemes, set by four tokens (`--header-search-icon-size`, `--header-search-icon-glyph-size`, `--header-search-icon-background`, `--header-search-icon-color`);
the white magnifier on green is 6.45:1.  
The full search field, and the phone header's Search button, are unchanged.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 20:40.  

| Change | File and line | What to edit |
|---|---|---|
| The circle's and magnifier's size and colours | `src/public/m3-tokens.css:40-43` | `--header-search-icon-*` |
| Where they are drawn | `src/public/header-single-row-m3.css:34-36` | the folded `.header-search` and its `.search-icon-btn` |

- Edge, 1000 px, the fold forced on: the circle 32 × 32 px `rgb(44, 106, 70)`, the magnifier 20 px white, in Light and Dark.
- `COLOR-CONTRAST.md`: Required pair `--header-search-icon-color` on `--header-search-icon-background` (3, both).
- Tests (written, not run): `tests/m3-assets.test.ts` "draws the header's folded search like the default avatar…";
  `tests/single-row-header-sheet.test.ts` updated for the new rules.
- The changed files parse.

## TWEAK153 Phone Search Icon And Bevel Below The Indicator  
[X] Resolved  
[ ] Run Tests  
![alt text](image-62.png)  

### RECOMMENDATION

From image-62.png:  

1. "This icon in the same size and colors as this": the phone header's Search button, a bare 20 px magnifier, drawn like the phone header's avatar:
   a 22 px green 100 % circle with a white 14 px magnifier, in both schemes, through the TWEAK152 tokens (`--header-search-icon-*`, 22 and 14 px on phones);
   its tap area is unchanged.
2. "Move the bevelled edge below the current item indicator": the open tab's 5 px indicator and the 6 px bevel both ended at the Tab Bar row's bottom, so the indicator covered the bevel.  
   The bevel now hangs 6 px below the row, so the indicator sits on it;
   on narrow screens the strip under the Tab Bar starts below the bevel instead of covering it.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 20:55.  

| Change | File and line | What to edit |
|---|---|---|
| The phone search circle's and magnifier's size | `src/public/m3-tokens.css` (phone type-scale block) | `--header-search-icon-size`, `--header-search-icon-glyph-size` |
| Its colours (all widths) | `src/public/m3-tokens.css:42-43` | `--header-search-icon-background`, `--header-search-icon-color` |
| Where the phone circle is drawn | `src/public/phone-m3.css:23,25` | `.header-search-tab-btn` and its `.search-icon` |
| The bevel below the row | `src/public/header-fixed-m3.css:27` | `.tab-bar-wrap::after` `bottom` |
| The narrow-screen strip below the bevel | `src/public/header-fixed-m3.css:41-42` | `.tab-bar-wrap::before` `top`, `height` |

- Edge, 416 px: the Search button 22 × 22 px `rgb(44, 106, 70)` with a white magnifier (4 px inset);
  at 416 and 1280 px the open tab's indicator sits on top of the bevel.
- Tests (written, not run): `tests/m3-assets.test.ts` "draws the Tab Bar's bevel below the open tab's indicator" and the phone sizes in the folded-search test;
  `tests/phone-sheets.test.ts` and `tests/header-fixed-sheet.test.ts` updated for the new rules.
- The changed files parse.

## TWEAK154 Create New Poll White Text  
[X] Resolved  
[ ] Run Tests  

![alt text](image-63.png) 

### RECOMMENDATION

From image-63.png: the admin page's Create New Poll with white text.  
Since TWEAK149 it is filled green 100 % (it is a `.btn-primary`), but its own rule still set its label to the surface colour, which is near-black in Dark;
that rule now gives it the filled-button pair, white on green 100 % in both schemes (6.45:1), like every other filled button.  
Its disabled look (production's 50 % opacity) is unchanged.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 20:56.  

| Change | File and line | What to edit |
|---|---|---|
| Create New Poll's colours | `src/public/admin-card-m3.css:961` | `background`, `color` (or the tokens at `src/public/m3-tokens.css:48-49` for every filled button) |

- Edge: `/admin` needs a signed-in creator, so the rule was checked by its computed colours on a copy of the button (the home page with `admin-card-m3.css` added): `rgb(44, 106, 70)` with white text in Light and Dark.
- Tests (written, not run): `tests/poll-card-assets.test.ts` "fills Create New Poll white on green 100 % in both schemes…" (was "labels Create New Poll in the surface colour…").
- The changed files parse.

## TWEAK155 Editor Help Text Black In The Labels Font  
[X] Resolved  
[ ] Run Tests  

![alt text](image-64.png)  

### RECOMMENDATION

From image-64.png: "All field support text and help text color=BLACK, `--crowdpoll-branding-labels-font`", in the poll editor.  
One rule, last in `admin-card-m3.css`, sets every explaining line in the labels font and `--md-sys-color-on-surface`:
  - a field's support line and counter ("One choice per line…", "16 / 50 choices");
  - a radio's or switch's description ("Off: choices are displayed…");
  - the paste, time-zone, "added by", locked and review notes ("Adds choices copied…", "Saving sends your poll to be reviewed again.").
- Black in Light as asked;
  in Dark it is white, since black on the Dark card would not read (as for the titles in TWEAK149).
- An error line, a duplicate count and a disabled row keep their own colours.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 21:06.  

| Change | File and line | What to edit |
|---|---|---|
| The help text's font and colour | `src/public/admin-card-m3.css:1347-1350` | `font-family`, `color`; the list of classes |

- Edge (a copy of the editor's help lines on the home page with `admin-card-m3.css` added): every line Carlito, `rgb(0, 0, 0)` in Light and white in Dark;
  an error line stays red.
- Tests (written, not run): `tests/m3-assets.test.ts` "sets the poll editor's support and help text in the labels font and the text colour".
- The changed files parse.

## TWEAK156 Bar Label Font Sizes  
[X] Resolved  
[ ] Run Tests  

What is the font-size of the labels on the Result Bars and Voting Bars  
on all viewport sizes?

### RECOMMENDATION

A question; the answer, from the code and measured in Edge.  

| Viewport | Result Bars (label and %) | Voting Bars (label) | Set by |
|---|---|---|---|
| wider than 640 px (desktop, tablet, the single-column widths, a maximized card) | 13 px on a bar 26 px tall or more; on a shorter bar, scaled down linearly to 7 px at 10 px tall; below 10 px no text | the same: 13 px, scaled down the same way | `scaleFontSize` in `src/public/pollCard.js:192-197`, from `RESULTS_FONT_MIN` 7, `RESULTS_FONT_MAX` 13, `RESULTS_FONT_FULL_HEIGHT` 26, `RESULTS_COMPACT_THRESHOLD` 10 (`src/public/pollCard.js:174-177`) |
| 640 px and narrower (phones) | 18 px on 25 px lines, every bar | 18 px on 25 px lines, every bar | Label Large on phones, `src/public/m3-tokens.css:397-398`, applied by `src/public/phone-card-m3.css:77-83` |

- Edge, signed out, the home page: at 1920, 1280, 900 and 641 px every Result and Voting Bar label measured 13 px (bars 26 to 50 px tall);
  at 640 and 390 px, 18 px (result bars 30 px, voting bars 52 px tall).
- Fonts: Result Bar labels and percentages in `--crowdpoll-branding-poll-labels-font` (Economica), Voting Bar labels in `--crowdpoll-branding-title-font` (Oswald), all at Label Large's weight.
- Nothing changed; to change a size, Type or Say it as a new tweak.

### ACCEPTED RECOMMENDATION

Answered 2026-11-27 21:12; no file changed.  

| Size | File and line | What to edit |
|---|---|---|
| Off-phone bar text, largest and smallest | `src/public/pollCard.js:175-177` | `RESULTS_FONT_MAX`, `RESULTS_FONT_MIN`, `RESULTS_FONT_FULL_HEIGHT` |
| Phone bar text | `src/public/m3-tokens.css:397-398` | `--md-sys-typescale-label-large-size`, `-line-height` (phone block; also sizes other Label Large text) |
| Phone bar text, bars only | `src/public/phone-card-m3.css:77-83` | `font-size`, `line-height` |

## TWEAK157 Poll Card Glow Twice As Fast  
[X] Resolved  
[ ] Run Tests  

Change the Poll Card glow animation to take 50% of the time

### RECOMMENDATION

The glow is the edge a poll card shows when it is lifted (pointed at or pressed): a blue line that grows from 1 to 4 px with a glow, then steps down through 3, 2 and 1 px and goes, in 1.5 s.  
It now takes 0.75 s, half the time;
its steps keep their share of it (they are percentages of the run), so it grows in 0.3 s, holds 0.11 s, and each step down lasts about 0.1 s.  
The card's rise and shadow (0.15 s) are unchanged, and with reduced motion there is still no animation.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 21:15.  

| Change | File and line | What to edit |
|---|---|---|
| The glow's length | `src/public/pollCard-m3.css:665` | `animation:cardEdgeGrow 0.75s` |
| Its steps | `src/public/pollCard-m3.css:666-677` | `@keyframes cardEdgeGrow` percentages |

- Tests (written, not run): `tests/client-maximized.test.ts` expects 0.75 s.
- The changed files parse.

## TWEAK158 Poll Bar Labels 25 Percent Larger  
[X] Resolved  
[ ] Run Tests  

Change the font-size of the label on the Poll Bars to be 
about 25% larger on all sizes.

### RECOMMENDATION

The labels (and the Result Bars' percentages) on the Result and Voting Bars about 25 % larger at every width, from the sizes given in TWEAK156:  

| Viewport | Was | Now |
|---|---|---|
| wider than 640 px | 13 px on a bar 26 px tall or more, down to 7 px at 10 px tall | 16 px (+23 %), down to 9 px (+29 %) |
| 640 px and narrower | 18 px (Label Large) | 22.5 px (Label Large × 1.25), on the same 25 px line |

- Off phones the two ends of the scale change (`RESULTS_FONT_MAX`, `RESULTS_FONT_MIN`), so a shrinking bar's text still scales between them;
  the "More choices" and "Show all" rows, which take the bars' size, grow with them.
- On phones only the bars' rule changes, so other Label Large text keeps its size.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-27 21:30.  

| Change | File and line | What to edit |
|---|---|---|
| Off-phone sizes | `src/public/pollCard.js:176-177` | `RESULTS_FONT_MIN`, `RESULTS_FONT_MAX` |
| Phone size | `src/public/phone-card-m3.css:81` | the `* 1.25` |

- Edge, signed out, the home page: at 1280 and 641 px every bar label and percentage 16 px (bars 26 to 50 px tall);
  at 640 and 390 px 22.5 px, every label inside its bar.
- Tests (written, not run): `tests/m3-assets.test.ts` "sizes the Poll Bars' labels about 25 % larger…";
  `tests/client-maximized.test.ts` (16 px) and `tests/phone-sheets.test.ts` (× 1.25) updated.
- The changed files parse.

## TWEAK159 Which Controls Use The Ghost Button Style  
[X] Resolved  
[ ] Run Tests  
WHich controls are styled using:  
.btn-header-ghost 

### RECOMMENDATION

A question; the answer, from the code.  
Four buttons carry `.btn-header-ghost`, in two places:

| Control | Where it shows | Made by | Styled by |
|---|---|---|---|
| Log In | the header's right end, signed out, on every page with the header | `src/public/app.js:462-466` | `src/public/site.css:186-200,223`, then `src/public/header-tab-bar-m3.css:17,184-210,434-490` (state layer, focus ring), and on narrow widths `header-single-column-m3.css:5,22`, `header-single-row-m3.css:27`, `phone-m3.css:14,64` |
| Cancel | the poll editor's footer, left, for a new poll (the set-up wizard) | `src/public/adminCard.js:2514` | `src/public/admin-card-m3.css:912,951-959` (outlined: 1 px outline border, transparent, `--crowdpoll-color-control` text), the shared button rules at `admin-card-m3.css:1024-1100`, and on phones `phone-admin-m3.css:233,236,319` |
| Save ("Save and finish later") | the same footer, right, beside Publish | `src/public/adminCard.js:2520` | as Cancel |
| Cancel | the poll editor's footer for an existing poll (beside Save changes) | `src/public/adminCard.js:2564` | as Cancel |

- No HTML page uses the class; all four are made in script.
- `app.js:10` and `adminCard.js:21` only give these buttons the ripple.
- Publish and Save changes are `.btn-header-primary`, not ghost buttons.
- Nothing changed; to restyle any of them, Type or Say it as a new tweak.

### ACCEPTED RECOMMENDATION

Answered 2026-11-28 05:02; no file changed.  

| Style | File and line | What to edit |
|---|---|---|
| Header Log In | `src/public/site.css:186-200`, `src/public/header-tab-bar-m3.css:184-210` | border, background, colour, size |
| Poll editor Cancel and Save | `src/public/admin-card-m3.css:951-959` | `border`, `background`, `color` |

## TWEAK160 Poll Card Top And Side Padding Smaller  
[X] Resolved  
[ ] Run Tests  
![alt text](image-65.png) 

### RECOMMENDATION

From image-65.png, on a poll card's front and back, at every width:

| Padding | Was | Now |
|---|---|---|
| Above the title (title section's top) | 18px; 20px on phones | 12px; 14px on phones (title, Maximize, Share and Follow 6px higher) |
| Left and right of the face | 22px; 20px on phones | 20px; 18px on phones (bars 4px wider) |

- The title section keeps reaching edge to edge and its sides match the face's, so the title stays in line with the bars;
  the title section's bottom, the rule and the space below it are unchanged.
- Only poll cards change;
  the Profile, Settings and sign-in cards and the poll editor keep their padding.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 05:42.  

| Change | File and line | What to edit |
|---|---|---|
| Face sides, off phones | `src/public/pollCard-m3.css:44` | `padding-left`, `padding-right` |
| Title section, off phones | `src/public/pollCard-m3.css:49-51` | `margin` (sides match the face), `padding` (top) |
| Face sides, phones | `src/public/phone-card-m3.css:2` | `padding-left`, `padding-right` |
| Title section, phones | `src/public/phone-card-m3.css:3` | `margin`, `padding` |

- Edge, signed out, the home page: at 1280 px the title 13px below the card's top (was 19), the bars 21px from each side (was 23);
  at 640 and 390 px, 15px (was 21) and 19px (was 21).
- Tests (written, not run): `tests/m3-assets.test.ts` "narrows a poll card face's side padding by 2px and its title section's top padding by 6px, at every width", and the title-section tests updated;
  `tests/client-maximized.test.ts` updated.
- The changed files parse.

## TWEAK161 Restore The Poll Card Padding  
[X] Resolved  
[ ] Run Tests  
I was manually experimenting with the CSS values of the recent change and I think I massed it up.  
Can you restore those changes if I did.

### RECOMMENDATION

Compared with TWEAK160's values, two had changed, both in `src/public/pollCard-m3.css` (off phones);
the phone values in `phone-card-m3.css` were as TWEAK160 left them:

| Value | TWEAK160 | Found | Restored to |
|---|---|---|---|
| The face's left and right padding (line 44) | 20px | 18px | 20px |
| The title section's left and right padding (line 51) | 20px | 16px | 20px |

- With 18px and 16px, the bars were 2px wider than TWEAK160's at each side and the title 4px further left than the bars.
- Other uncommitted hand edits are not part of TWEAK160, so they are left as they are:
  - the Log In and poll editor Cancel and Save button colours (`header-tab-bar-m3.css:199-201`, `admin-card-m3.css:952-954`);
  - the phone header buttons' height 32px (`phone-m3.css:17`, was 48px);
  - trailing spaces in `m3-tokens.css:60` and `header-tab-bar-m3.css:201`.
- If any of those should go back too, Type or Say it as a new tweak.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 09:27.  

| Change | File and line | What to edit |
|---|---|---|
| Face sides, off phones | `src/public/pollCard-m3.css:44` | `padding-left`, `padding-right` |
| Title section sides, off phones | `src/public/pollCard-m3.css:51` | `padding` |

- Edge, signed out, the home page: the same as TWEAK160 measured;
  at 1280 px the title 13px below the card's top and the bars 21px from each side, at 390 px 15px and 19px.
- Tests: none changed; TWEAK160's tests already expect these values.
- The changed file parses.

## TWEAK162 Phone Poll Card Top And Bottom Padding Smaller  
[X] Resolved  
[ ] Run Tests  

On viewports 640- and under, reduce the top padding of the Poll Card by 2 px. 
On viewports 640- and under, reduce the bottom padding of the Poll Card by 2 px. 

### RECOMMENDATION

At 640px and narrower, a poll card's front and back:

| Padding | Was | Now |
|---|---|---|
| Top (the title section's, above the title) | 14px | 12px (title and its icons 2px higher) |
| Bottom (the face's, below the footer) | 20px | 18px |

- The card is 4px shorter;
  the sides (18px) and wider screens are unchanged.
- The face's own top padding stays 20px, since the title section reaches out over it edge to edge;
  the title section's padding is what sets the space above the title.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 09:42.  

| Change | File and line | What to edit |
|---|---|---|
| Bottom padding, phones | `src/public/phone-card-m3.css:2` | `padding-bottom` |
| Top padding, phones | `src/public/phone-card-m3.css:3` | `padding` (first value) |

- Edge, signed out, the home page: at 640 and 390px the title 13px below the card's top (was 15) and the last line 19px above its bottom (was 21), the card 465px tall (was 469);
  at 641px unchanged.
- Tests (written, not run): `tests/m3-assets.test.ts`, the phone title-section and face-padding expectations updated.
- The changed file parses.

## TWEAK163 Poll Card Title Descenders Not Cut Off  
[X] Resolved  
[ ] Run Tests  

Is it possible to prevent the title of a poll card from cutting of decsending letter,  
without increasing the line spacing?  
![alt text](image-66.png)

If not, increase the line sapcing just enough to prevent the title from cutting off descending letters.

### RECOMMENDATION

Yes, without changing the line spacing.  
The cut happens only at 640px and narrower, where a poll card's title is clamped to three lines (`overflow:hidden`) on 1.0 line height:
the clip is the title's box, which ends at the last line's bottom, and Oswald's g, j, p, q and y reach 0.14em below it (3.5px at 25px).  
Wider screens and the maximized card do not clamp the title, so nothing is cut there.

- The clamped title gets `padding-bottom:0.14em` (the clip reaches the descenders) and `margin-bottom:-0.14em` (the space it takes is unchanged);
  the line height stays 1.0, and the title section's height and everything below it do not move.
- 0.14em is exactly the descent of Oswald's g, j, p, q, y and the space above a fourth line's capitals and ascenders,
  so a title longer than three lines still shows nothing of its fourth line.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 09:48.  

| Change | File and line | What to edit |
|---|---|---|
| The room under a phone title's last line | `src/public/phone-card-m3.css:16-17` | `padding-bottom`, `margin-bottom` (keep the two equal) |

- Edge, 390px: "Favorite Dish at Thanksgiving Dinner" shows the whole g;
  a title clamped at three lines with g, p and q on its third line and capitals and d, l on its fourth shows every descender and nothing of the fourth line;
  the title sections' heights unchanged (89px and 124px).
- Tests (written, not run): `tests/m3-assets.test.ts` "shows the descenders of a phone poll card's clamped title without changing its line height".
- The changed file parses.

## TWEAK164 Phone Header Items 2px Taller And A Menu Icon  
[X] Resolved  
[ ] Run Tests  

On phones 640px and less,  
it looks like I got too aggressive trying to reduce the sise of the elemtn in the top row of the header.  

Increase the height of each element by 2px, and the width as necessary to keep the proportions correct.  
Change the chevron to a hambuger icon, with  --header-text color (no background )

### RECOMMENDATION

At 640px and narrower, each item in the header's top row 2px taller, its width in proportion:

| Item | Was | Now |
|---|---|---|
| Logo | 22 x 22px | 24 x 24px |
| Wordmark | 165 x 26.7px | 177 x 28.7px |
| Search (green circle, white magnifier) | 22px, 14px magnifier | 24px, 15px magnifier |
| Create Poll icon | 20px | 22px (its label unchanged) |
| Log In (signed out) | 86 x 32px, 20px sides | 90 x 34px, 22px sides |
| Avatar | 22px | 24px |
| Menu: the chevron | an 18px tan chevron | a 20px three-line menu icon in `--header-text`, no background |

- Text (the Create Poll label, the user name) keeps its size.
- The menu icon is on phones only;
  wider screens keep the chevron.
- The row is 22px wider for a member, and the user name, which gives way first, is narrower by as much:
  at a 390px-wide screen it now shows almost nothing (it already showed only a letter or two), and at 430px about 40px of it.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 10:00.  

| Change | File and line | What to edit |
|---|---|---|
| Logo, wordmark | `src/public/phone-m3.css:10-11` | `width` (height follows) |
| Log In button | `src/public/phone-m3.css:17-18` | `height`, `padding` |
| Avatar | `src/public/phone-m3.css:29` | `width`, `height` |
| Menu icon on phones | `src/public/phone-m3.css:30-31` | the chevron `display:none`; the icon's `width`, `height`, `color` |
| Create Poll icon | `src/public/phone-m3.css:64` | `width`, `height` |
| Search circle and magnifier | `src/public/m3-tokens.css:379-380` | `--header-search-icon-size`, `--header-search-icon-glyph-size` |
| Menu icon hidden off phones | `src/public/header-tab-bar-m3.css:268` | `display` |
| The menu icon's drawing | `src/public/app.js:296` | the `avatar-btn-menu-icon` SVG |

- Edge, signed out and as a member (the session answer stubbed), at 640, 430 and 405px: every item at the sizes above, the menu icon 20px in the header's text colour, the row on one line;
  at 641px the chevron as before and no menu icon.
- Tests (written, not run): `tests/m3-assets.test.ts` "shows a three-line menu icon in place of the avatar button's chevron on phones only" and the phone search sizes;
  `tests/phone-sheets.test.ts` header test updated.
- The changed files parse.

## TWEAK165 Phone Header Name Room Moves Beside The Logo  
[X] Resolved  
[ ] Run Tests  
 Header in phones is looking GREAT!  

 A couple small tweaks described in this image:  
 ![alt text](image-67.png)

### RECOMMENDATION

- **The gap between the avatar and the menu icon**: 4px → 2px, on phones only.
- **The room left of the user name**: it is not free space in the row but inside the name's box.
  The box is as wide as the room allows, while its wrapped, right-aligned lines are shorter.
  On phones, `headerFit.js` (which already measures the header on every resize, header rebuild and font load) narrows the box to its widest shown line;
  the row then has room to spare, and that goes where the row's spare room already goes, between the wordmark and the Search icon.
- In Edge, for "David Brooks 123 123123":

| Screen width | Name box was | Now | Moved left of Search |
|---|---|---|---|
| 600px | 125px | 97px | 28px |
| 500px | 108.6px | 97px | 11.6px |
| 430px | 38.6px | 40px | none (the name already fills its box) |

- When the first line is shorter than the second ("David" over "Brooks 1…"), the space left of the shorter line stays: it belongs to the line, not the box.
- Wider than 640px nothing changes.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 11:42.  

| Change | File and line | What to edit |
|---|---|---|
| Avatar-to-menu-icon gap | `src/public/phone-m3.css:29` | `gap` |
| The name's box narrowed to its lines | `src/public/headerFit.js:59-76` | `fitNameToItsLines` |

- The developer's own `m3-tokens.css` edits (phone Search back to 22px with a 14px magnifier, the unused header edge lines removed) are kept;
  `tests/m3-assets.test.ts` now expects 22/14, and `tests/header-fixed-sheet.test.ts` no longer expects `--header-edge-lines`.
- Tests (written, not run): `tests/client-header-fit.test.ts` "the user name on phones" (three tests);
  `tests/phone-sheets.test.ts` the 2px gap.
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK166 Brand Wordmark Redesigned In The Brand Fonts  
[X] Resolved  
[ ] Run Tests  

Now that we have almost finalized the brand fonts,  
it is time to redesign the Brand Word Mark using some of those fonts, to be consistent with the overall brand identity.  

I put the current svg in 
`specs\20261120-175903-COLOR-CONTRAST\brand-wordmark.svg`  

The word "Crowd" will be rendered using the Poll Card title (question) font:  
--crowdpoll-branding-title-font:'Oswald', weight, spacing.  
But different than the title, amke it italicized similar to the current word mark.  

The word "poll", the same except color.  

I am going to need to experiment with colors.  
To start, make "Crowd" --crowdpoll-green (which is currently #006120)

Make "poll"   --crowdpoll-red (which is currently #EC0606)  

Render ".vote" using --crowdpoll-branding-mono-font:'Roboto Mono' 
letter spacing same as the word "Crowd". Normal weight.
Color #545F55  

"TM" using  --crowdpoll-branding-labels-font:'Carlito'  
Color: #000000
Appropriate size and placement. 

Before integrating it in the site,  
place the SVG in
`specs\20261120-175903-COLOR-CONTRAST\brand-wordmark-2026-11-28.svg`

### RECOMMENDATION

A new SVG, built from the site's committed font files, with every letter drawn as a path, so it shows the same wherever it is used and loads no font:

| Part | Font | Weight, spacing | Slant | Colour |
|---|---|---|---|---|
| Crowd | Oswald (the poll card title's) | 450, -0.04em, with the font's kerning | 11 degrees, like the current mark | #006120 (`--crowdpoll-green`) |
| Poll | Oswald | 450, -0.04em | 11 degrees | #EC0606 (`--crowdpoll-red`) |
| .vote | Roboto Mono | 400, -0.04em | upright | #545F55 |
| TM | Carlito | 400 | upright | #000000 |

- Sizes: Crowd and Poll have a 250-unit cap height (the current mark's is about 245);
  .vote a 100-unit x-height, sitting on the same baseline;
  the TM a 44-unit cap height, its top level with the tops of the capitals, 8 units right of Poll's slanted last stroke.
- .vote is placed by its dot's ink, 14 units right of Poll's last stroke at the baseline, because a monospaced dot sits in the middle of its cell and would leave a wide gap.
  The letters of "vote" stay evenly spaced as a monospace font sets them, so they are looser than the condensed Oswald.
- "Poll" keeps its capital P, as in the current mark and the name CrowdPoll.
- The mark is 1520 x 267 (the current one is 1914 x 310), because Oswald is condensed; 6.5 KB.
- To try other colours, change the four `fill` values in the file, one per part, in the order Crowd, Poll, .vote, TM.
- The site still shows the current mark;
  putting this one in the header is a later tweak.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 12:09.  

| Change | File | What to edit |
|---|---|---|
| The new wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-2026-11-28.svg` | the four `fill` values (Crowd, Poll, .vote, TM) |

- Checked in Edge beside the current mark, at 120px tall on white and at the phone header's size on the header green.
- No site file changed, so there are no tests.

## TWEAK167 Wordmark Bolder CrowdPoll And TM, Tighter .vote  
[X] Resolved  
[ ] Run Tests  

I would like the weight of "CrowdPoll" to be slightly bolder.  
What would be the description of the weight currently.  

Reduce the letter spacing of ".vote" to be comparable to "CrowdPoll".  

Make the weight of "TM" to bolder.  

### RECOMMENDATION

- **The weight of "CrowdPoll" was 450**, between Regular (400) and Medium (500), with no name of its own;
  it is the poll card title's weight (`--crowdpoll-card-title-weight`).
  Now **500, Medium**: one step bolder.
  Oswald goes on to SemiBold (600) and Bold (700) if more is wanted.
- **.vote's letter spacing**: -0.04em → -0.09em.
  A monospace font gives each letter the same wide cell, so at -0.04em the gaps between the letters of "vote" were about twice CrowdPoll's, measured against each font's lowercase height (0.168 against 0.073);
  at -0.09em they are 0.073, the same.
  The gap between Poll and the dot is unchanged.
- **TM**: Carlito Regular → Carlito Bold (700), the same size and place.
- The colours are unchanged;
  the mark is now 1521 x 268.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 12:20.  

| Change | File | What to edit |
|---|---|---|
| CrowdPoll bolder, .vote tighter, TM bold | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-2026-11-28.svg` | the file is regenerated from the fonts; colours are its four `fill` values |

- Checked in Edge beside the previous version, on white and at the phone header's size on the header green.
- No site file changed, so there are no tests.

## TWEAK168 Tab Bar Menu With An Icon Row And Group Lines  
[X] Resolved  
[ ] Run Tests  

We are going to redesign the kebab menu on the Tab Bar.

I am patterning it after the Chrome browser's menu on Android as shown here:  
![alt text](image-7.png)  

Here is a rough mockup of the new menu design:  
![alt text](image-8.png)  

There will be a row at the top of the menu for icons.  
The first icon now will be a refresh icon.  
It will be rendered using:  
  --crowdpoll-color-light-control:var(--crowdpoll-green-10-percent);   
  --crowdpoll-color-on-light-control:var(--crowdpoll-green-100-percent); 
The size will be slightly larger than the icons on the menu item rows.  

There will be lines separating the related menu items for better visual distinction.  
Those lines will be rendered in color:  
--line  which is currently :var(--crowdpoll-green-50-percent)  

### RECOMMENDATION

The two images this tweak links, `image-7.png` and `image-8.png` in this folder, are header screenshots from 2026-11-23;
the Chrome menu and the mockup are `scratchPad/image-7.png` and `scratchPad/image-8.png`, which this recommendation follows.

- **An icon row at the top of the menu**, its buttons on the right, as in the mockup.
  - The first button is Refresh, a circle in `--crowdpoll-color-light-control` with the refresh arrows in `--crowdpoll-color-on-light-control`.
  - It is a little larger than the tab icons: 30px against their 24px, and on phones 36px against 28px (the arrows 18px, on phones 22px).
  - It presses the Tab Bar's own Refresh, so it refreshes the current tab exactly as that does;
    while that one is unavailable (the wait between refreshes, or a tab with nothing to refresh) it shows greyed and does nothing, with the same tooltip.
  - It is the menu's first item for the arrow keys: Home goes to it, and Up from it goes to the last tab.
  - On a page whose Tab Bar has no Refresh (the pages other than the home page) the row is left out.
- **Lines in `--line`** (1px, inset 16px from each side): under the icon row, and between the groups Home | Your Polls, Shared With You, Your Votes | Trending, Newest, Following (and Live when it is on) | Search.
  A group with no tab shown (a guest has no Home) draws no line of its own.
- The menu's tabs, their order, icons and the current tab's underline are unchanged.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 12:33.  

| Change | File and line | What to edit |
|---|---|---|
| The icon row, the Refresh button, the lines between groups | `src/public/tabBarScroll.js:84-142` | `MENU_GROUPS` (the groups), `menuActions`, `buildTabMenu` |
| What the Refresh button does | `src/public/tabBarScroll.js:202-213` | the menu's click handler |
| Row, button and line styles | `src/public/single-column-m3.css:194-200` | `.tab-menu-actions`, `.tab-menu-action` (size, colours), `.tab-menu-divider` (`--line`, thickness, inset) |
| Button size on phones | `src/public/phone-m3.css:142-143` | `width`, `height` |

- Edge, signed out, at 430px and 800px: the row at the top with the Refresh circle at the right (greyed in its wait), a line under it and between the groups, the current tab focused when the menu opens.
- Tests (written, not run): `tests/client-tab-bar-scroll.test.ts` two new tests (the row and the lines; the Refresh press and its unavailable state) and the arrow-key test now passing through Refresh;
  `tests/m3-assets.test.ts` the colours and lines;
  `tests/phone-sheets.test.ts` the phone size.
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK169 3D Wordmark After The Mockup  
[X] Resolved  
[ ] Run Tests  


I am going to experiment with a black 3D effect as shown in this mockup:  
  
![](brand-wordmark-02.png)  

I also greatly decreased the letter spacing.  
Please render an SVG that mimics the mockup,  
and put it in:   
`specs\20261120-175903-COLOR-CONTRAST\brand-wordmark-3d-01.svg`

### RECOMMENDATION

A new SVG mimicking `brand-wordmark-02.png`, every letter a path as before:

| Part | Font | Weight, spacing | Colour |
|---|---|---|---|
| Crowd, Poll | Oswald, slanted 11 degrees | 700 (Bold), -0.085em (was 500, -0.04em) | #006120, #EC0606 |
| The 3D depth | the same letters, behind them | 9 units left and 7 down, at a 250-unit cap height | #000000 |
| .vote | Carlito, upright (the mockup's .vote is in a Lato-like face, and Carlito is drawn from Lato) | 400, -0.02em, a 112-unit x-height | #000000 |
| TM | Carlito | 700 | #000000 |

- The depth is a solid extrusion, not a soft shadow: six copies of CrowdPoll in black, each a step further out, behind the coloured letters, so the black reads as the letters' sides.
- The mockup's letters touch;
  at -0.085em the letters of Crowd just meet, as there;
  tighter (-0.10em was tried) they run into one another.
- .vote is black as in `brand-wordmark-02.png`;
  the earlier mockup `brand-wordmark-01.png` has it in #545F55.
- The mark is 1469 x 276 and 7.9 KB.
- The site still shows the current mark.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 13:15.  

| Change | File | What to edit |
|---|---|---|
| The 3D wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-3d-01.svg` | `fill` values in order: the depth (on the `<g>`), Crowd, Poll, .vote, TM; the depth's offsets are the `translate` values of the `<use>` copies |

- Checked in Edge under the mockup, at 150px tall on white and at the phone header's size on the header green.
- No site file changed, so there are no tests.

## TWEAK170 Wordmark Without Depth, Crowd Outlined  
[X] Resolved  
[ ] Run Tests  

Okay, we have the 3D effect as a reference.  

Now, remove the the 3D effect    
and please render the word "Crowd" with a thin black outline.  

### RECOMMENDATION

- A new file, `brand-wordmark-outline-01.svg`, so `brand-wordmark-3d-01.svg` stays as the reference.
- It is the 3D mark without the black depth: the same fonts, weights, spacing, sizes and colours.
- **"Crowd" has a thin black outline**: 5 units wide, centred on the letters' edges, at a 250-unit cap height (2% of it).
  Where the letters touch, the outline also draws the line between them.
  At the phone header's size (about 29px tall) the outline is about half a pixel, so it shows as a dark edge rather than a drawn line;
  a wider one is the `stroke-width` value.
- "Poll", ".vote" and "TM" have no outline.
- The mark is 1465 x 274 and 7.2 KB.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 13:25.  

| Change | File | What to edit |
|---|---|---|
| The outlined wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-outline-01.svg` | on the Crowd `<use>`: `stroke` (colour), `stroke-width` (thickness); the `fill` values in order Crowd, Poll, .vote, TM |

- Checked in Edge under the 3D reference, at 150px tall on white and at the phone header's size on the header green.
- No site file changed, so there are no tests.

## TWEAK171 Thinner Outline, Crowded Crowd  
[X] Resolved  
[ ] Run Tests  

Looks good, let's try a thinner outline. 
And make the leteter spacing of the word "Crowd" slightly tighter.  
This suggests "Crowd" when the letters are crowded.  

### RECOMMENDATION

- A new file, `brand-wordmark-outline-02.svg`, so `brand-wordmark-outline-01.svg` stays for comparison.
- **The outline**: 5 → 3 units (1.2% of the cap height).
- **"Crowd"**: -0.085em → -0.10em, so its letters overlap a little, each outline crossing its neighbour;
  -0.11em was tried as well, and starts to close the letters' openings.
  The step from the d to the P follows Crowd's spacing.
- "Poll" stays at -0.085em; .vote and TM are unchanged.
- The mark is 1440 x 272.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 13:32.  

| Change | File | What to edit |
|---|---|---|
| Thinner outline, tighter Crowd | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-outline-02.svg` | `stroke-width` on the Crowd `<use>`; the letter spacing is in the letters' positions, so a different spacing is a regenerated file |

- Checked in Edge beside outline-01 and the -0.11em try, at 120px tall on white and at the phone header's size on the header green.
- No site file changed, so there are no tests.

## TWEAK172 Tab Bar Arrows And Kebab In The Row Above 640px  
[X] Resolved  
[ ] Run Tests  

Now, just as for viewports 640px and less,  
when all the tab Bar iutems won't fit and scroll arrows (<< >>) appear:  
![alt text](image-68.png)  

do the same for 641 and up when the tab Bar items exceed the available width and scroll arrows appear.  
Here is how it appears now:  
![alt text](image-69.png)  

Also, render the kebab menu icon right justified on the row, regardless of the width.  
This will require adjusting the Tab bar layout so that the >> arrows are to the left of the kebab menu.  

### RECOMMENDATION

The scroll arrows and the all-tabs menu button exist only at 900px and narrower (wider, every tab fits and neither is shown);
between 641 and 900px they now behave as on phones:

| | Was (641-900px) | Now |
|---|---|---|
| Scroll arrows | laid over the first and last tabs | in the row, either side of the tabs, as on phones |
| All-tabs button | the list icon (dots and lines) under the row, at the right | the kebab (as on phones), in the row, flush right, after the right arrow |
| Its menu | opened 40px lower, under the button | just under the row, at the right |
| Refresh while a maximized card's Back arrow is shown | under the row, left of the list icon | under the row at the right, where the list icon was |

- The kebab shows at every width at which the button is shown, whether or not the arrows are.
- The tabs keep their wider-screen look (icon above the label);
  only the arrows and the button follow the phone layout.
- The list icon is no longer shown at any width;
  its drawing stays in the page for now.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 13:40.  

| Change | File and line | What to edit |
|---|---|---|
| The kebab in the row | `src/public/single-column-m3.css:127-130` | `.tab-menu-btn` (size, colour), which icon is hidden |
| The arrows in the row | `src/public/single-column-m3.css:131` | `.tab-scroll-arrow:not([hidden])` |
| The menu's place | `src/public/single-column-m3.css:154` | `top` |
| Refresh beside the Back arrow | `src/public/single-column-m3.css:105` | `right` |

- Edge, signed out: at 660px the arrow » and then the kebab at the row's right, the menu opening under the row;
  at 800 and 900px the kebab flush right with no arrows;
  at 430px the phone row as before.
- Tests (written, not run): `tests/single-column-sheets.test.ts` the button and menu test rewritten and a new test for the arrows in the row;
  `tests/header-tan-accents.test.ts` now expects the list icon hidden.
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK173 More Crowded Crowd, Black Overlaps, Oswald .vote  
[X] Resolved  
[ ] Run Tests  

Back to the Brand Word Mark...

pursuing the crowded word "Crowd",  
make it even more crowded,  
and where the letters overlap, fill the overlap wiuth black to match the outline.  

Increase the spacing between "Crowd" and "Poll" so ensure they are distinct.  
And increase spacing between the "P" and "o" in "Poll" since they are touching.  

And lets try using Oswald with the font settings of the subtitle on the Poll Card.  

TM looks good they way it is. 

### RECOMMENDATION

A new file, `brand-wordmark-crowded-01.svg`; outline-02 stays for comparison.

| Part | outline-02 | crowded-01 |
|---|---|---|
| Crowd's letter spacing | -0.10em | -0.12em (-0.14em was tried, and starts to bury the w) |
| Where Crowd's letters overlap | green, the outlines crossing | **black**, matching the outline |
| From Crowd's d to Poll's P | Crowd's spacing (the letters touched) | Poll's spacing plus 28 units, so the two words stand apart |
| P to o in Poll | touching | 14 units further apart |
| .vote | Carlito 400, -0.02em | **Oswald 250 (Light), no tracking**: the poll card subtitle's settings, the same 112-unit x-height |
| Outline, Poll, TM | 3 units; Oswald 700, -0.085em; Carlito Bold | unchanged |

- "The font settings of the subtitle" is read as being for .vote, the one part not already in Oswald;
  CrowdPoll at the subtitle's weight (250) would be a light, thin mark.
- The overlaps are each letter clipped to the letter before it, painted black, so they follow the letters' shapes exactly.
- The mark is 1319 x 272 and 6.8 KB.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 13:43.  

| Change | File | What to edit |
|---|---|---|
| The crowded wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-crowded-01.svg` | the `fill` values in order: Crowd, the overlaps; then the outline's `stroke` and `stroke-width`; then Poll, .vote, TM |

- Checked in Edge beside outline-02 and the -0.14em try, at 120px tall on white and at the phone header's size on the header green.
- No site file changed, so there are no tests.

## TWEAK174 Tab Bar Kebab At Every Width  
[X] Resolved  
[ ] Run Tests  

The kebab menu icon should also appear  on the right in the Tab Bar, regardless of the available width.  

And the actual memnu should always have the elements that it has on phone viewports:  
![alt text](image-70.png)

### RECOMMENDATION

- Above 900px the kebab was hidden;
  it now shows there too, the last thing in the row, at its right edge, with Refresh just left of it.
- Its menu opens under the row at the right, as it does narrower, with the icon row, the group lines and the same items.
- At 900px and narrower nothing changes: the kebab is already last in the row, after the right scroll arrow.
- The menu's styles moved out of the 900px block so they apply at every width;
  the few values that block sets (the highlight strengths, the label scale, the right edge) are given their 900px values, or full size and no inset, above it.
- The site's other pages with a Tab Bar (admin, profile, settings) load the same sheet, so they show the kebab too.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 13:47.  

| Change | File and line | What to edit |
|---|---|---|
| The kebab and its menu at every width | `src/public/single-column-m3.css:3-93` | the rules, now outside the media blocks |
| The kebab last in the row | `src/public/single-column-m3.css:19` | `order` |

- Edge, signed out: at 1300, 1000 and 901px Refresh and then the kebab at the row's right, the menu opening under the row at the right;
  at 660 and 430px as before.
- Tests (written, not run): `tests/single-column-sheets.test.ts` the sheet-layout test, the highlight test and the button test updated for the rules outside the 900px block.
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK175 Kebab Always At The Right Above 900px  
[X] Resolved  
[ ] Run Tests  

Finally, the kebab icon should always be right justified on the row. 
Above, 900px it isn't now.  

### RECOMMENDATION

- Above 900px the kebab reached the right edge only because Refresh, just before it, is pushed to the right.
  Where Refresh is not shown, on the Live Results tab and on the admin, profile and settings pages, the kebab sat just after the last tab.
- Now the row of tabs takes the spare width, so whatever follows it, Refresh and the kebab or the kebab alone, sits at the right edge.
  The tabs stay at the left, as before.
- At 900px and narrower the tabs already took the spare width, so nothing changes there.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 13:53.  

| Change | File and line | What to edit |
|---|---|---|
| The tabs take the spare width | `src/public/single-column-m3.css:3` | `#tabBar{ flex-grow:1; }` |

- Edge, signed out and as a member, at 1300 and 1000px: the kebab at the row's right edge with Refresh, and with Refresh hidden (the Live Results state);
  at 660 and 430px as before.
- Tests (written, not run): `tests/single-column-sheets.test.ts` the sheet-layout and button tests expect the rule.
- The changed files parse.

## TWEAK176 Wordmark With Crowd Just Touching  
[X] Resolved  
[ ] Run Tests  

Okay, the outline and the overlap isn't getting good feedback.  
Let revert back to having the letters in "Crowd" just touching with no overlap.  
And I guess we need a bit less space between "Crowd" and "Poll". 
And a tiny bit less space between "P" and "o".  

And a bit less in the word "vote".  
The spacing between "l . v" is good.  

### RECOMMENDATION

A new file, `brand-wordmark-touching-01.svg`; crowded-01 stays for comparison.

| Part | crowded-01 | touching-01 |
|---|---|---|
| Crowd's letters | -0.12em, overlapping, the overlaps black, a 3-unit black outline | **just touching**: each letter placed so its nearest point meets the letter before it; no overlap, no outline |
| Crowd to Poll | Poll's spacing plus 28 units | plus **18** units |
| P to o | 14 units apart | **10** units apart |
| The letters of "vote" | no tracking | **-0.03em** |
| Poll to the dot, TM, colours, fonts | unchanged | unchanged |

- "Just touching" is measured on the letters' shapes, not their boxes: for each pair, the closest the two outlines come at any height is zero.
  The slant moves both letters alike at each height, so they touch slanted as upright.
- The mark is 1329 x 269 and 5.9 KB.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 13:56.  

| Change | File | What to edit |
|---|---|---|
| The touching wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-touching-01.svg` | the four `fill` values in order: Crowd, Poll, .vote, TM |

- Checked in Edge beside crowded-01, at 120px and 240px tall on white and at the phone header's size on the header green.
- No site file changed, so there are no tests.

## TWEAK177 Header Hamburger Menu And Help Pages  
[X] Resolved  
[ ] Run Tests  

Now redesigning the hamburger menu in the header... 

Similar to the kebab menu,  
however, as of yet there are no icons to put there,  
so the menu will be,  
when logged in:  

( ) Home  
( ) Search  
------------  
( ) Create Poll  
( ) Poll Administration  
------------  
( ) Edit Profile  
( ) Site Settings  
------------  
(?) FAQ  
( ) Contact Us
------------
( ) Logout

When not logged in, there will also be a hamburger menu:  

( ) Home  
( ) Search  
------------  
( ) Create Poll  
------------  
(?) FAQ  
( ) Contact Us
------------
( ) Login


Suggest an icon for "Login", Contact Us.  
FAQ will be a typical (?).  

Create empty pages for:  
- FAQ  
- Contact Us  
They will have the same style as the Terms of Service page.

### RECOMMENDATION

- One menu builder for members and guests, with the groups and lines the requirement lists;
  the lines are the Tab Bar menu's (1px, `--line`).  
- Member: Home, Search | Create Poll, Poll Administration | Edit Profile, Site Settings | FAQ, Contact Us | Logout.  
  Create Poll stays greyed with its reason for a member without the permission, and Poll Administration only for a creator.  
  Create Poll now shows in the menu at every width, not only on phones.  
- Guest: Home, Search | Create Poll | FAQ, Contact Us | Login.  
  A guest's Create Poll leads to Login.  
- The guest opens the menu from a three-line button right of Log In, at every width;
  the Search icon and the Log In button stay where they were.  
- Home and Search select their tab in place on the home page, and go to `/?tab=home` or `/?tab=search` elsewhere.  
- Icons, in the menu's style (a filled disc with the symbol cut out):
  - Search: the Search tab's magnifier;
  - FAQ: a question mark;
  - Contact Us: an envelope;
  - Login: Logout's door and arrow mirrored, the arrow going in.  
- New pages `/faq` ("Frequently Asked Questions") and `/contact` ("Contact Us"): copies of the Terms page with only the heading, the same sheets and scripts.  
  Their routes are in `pages.ts` and `openapi.json`, and an account that has not accepted the current Terms can still read them, as it can the Terms and the Privacy Policy.  
- The "no icons to put there" row of the Tab Bar's menu is left out here.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 14:43.  

| Change | File and line | What to edit |
|---|---|---|
| Menu icons (Login, Search, FAQ, Contact Us) | `src/public/app.js:310-317` | `LOGIN_GLYPH`, `SEARCH_GLYPH`, `FAQ_GLYPH`, `CONTACT_GLYPH` |
| Menu items, order and lines | `src/public/app.js:357-492` | `menuItem(...)` and `menuLine()` calls |
| Guest's menu button and Log In | `src/public/app.js` (end of `renderSiteHeader`) | `slot.replaceChildren(searchTabButton(), login, user)` |
| Guest's menu icon | `src/public/header-tab-bar-m3.css` | `.header-user--guest .avatar-btn-menu-icon` |
| Lines between groups | `src/public/header-tab-bar-m3.css` | `.avatar-menu-divider` |
| Greyed Create Poll at every width | `src/public/header-single-column-m3.css:1-12` | the rules, now outside the 640px block |
| The pages | `src/public/faq.html`, `src/public/contact.html` | inside `<main class="legal-doc">` |
| Their routes | `src/routes/pages.ts:241-242`, `postman/openapi.json` | `/faq`, `/contact` |
| Readable before accepting the Terms | `src/public/app.js:31` | `TERMS_EXEMPT_PATHS` |

- Edge, signed out at 430px: the three-line button after Log In opens Home, Search | Create Poll | FAQ, Contact Us | Login.  
- Edge, an administrator at 1300px: Home, Search | Create Poll, Poll Administration | Edit Profile, Site Settings | FAQ, Contact Us | Logout.  
- The running server answers 404 for `/faq` and `/contact` until it is restarted (it was not restarted here).  
- Tests (written, not run):
  - `tests/client-create-poll-item.test.ts`: the orders, a guest's Create Poll, the icons, and a new describe for the groups, the new items, the guest's button and Search in place;
  - `tests/client-home-menu-item.test.ts`, `tests/client-home.test.ts`, `tests/client-site-settings.test.ts`: the new orders and the guest's menu;
  - `tests/single-column-sheets.test.ts`: Create Poll's rules outside the 640px block;
  - `tests/m3-assets.test.ts`: the two pages' sheets and scripts, the guest's icon and the lines;
  - `tests/legal-pages.test.ts`: the two pages match the Terms page but for title and content.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK178 Menus Close On Any Outside Click  
[X] Resolved  
[ ] Run Tests  

Clicking anywhere outside the kebab menu should close it.  
In this screenshot I had the kebab menu open and then clicked the hamburger icon.  
Both were still open:  
![alt text](image-71.png)   

### RECOMMENDATION

- The cause: the header menu's button stopped its click, so the click never reached the document, where the kebab menu listens for a click outside it.  
- The header button no longer stops its click;
  the header menu's own outside-click listener ignores clicks on its button instead.  
- Both menus now listen for the outside click in the capture phase, before any control can stop it.  
  Several card controls stop their clicks (share, read more, the line graph, tooltips, the notes editor), so either menu would otherwise stay open when one of them is clicked.  
- Opening either menu now closes the other.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 15:29.  

| Change | File and line | What to edit |
|---|---|---|
| Header menu button lets its click through | `src/public/app.js:450-453` | the button's click listener |
| Header menu closes on outside clicks (capture) | `src/public/app.js:459-463` | the document click listener |
| Kebab menu closes on outside clicks (capture) | `src/public/tabBarScroll.js:216-217` | `closeMenuOnOutsideClick` listener |

- Edge, signed out at 430px:
  - kebab open, then hamburger: only the header menu is open;
  - then kebab: only the kebab menu is open;
  - either menu open, then a button that stops its click: both closed.  
- Tests (written, not run):
  - `tests/client-tab-bar-scroll.test.ts`: closes on a control that stops its click, and the two menus close each other;
  - `tests/client-create-poll-item.test.ts`: the header menu closes on a control that stops its click, and its button's click reaches the document.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK179 Traced Drawing-Tool Wordmark In The Header  
[X] Resolved  
[ ] Run Tests  

We got funky with the Word Mark in a drawing tool.  

![alt text](brand-wordmark-10.png)  

Please create an SVG from that PNG and place it in the header of the site so we can see it in context and at the various viewport sizes. 

### RECOMMENDATION

- Trace the PNG one ink at a time, so the SVG keeps the exact brand colours: Crowd #006120, Poll #EC0606, the TM and .vote #000000.  
  The PNG's white is left out, so the gaps between the letters show the header behind them.  
- The PNG's slanted edges are stair-stepped;
  the trace smooths them (by about one source pixel) and drops the few pink edge specks around Crowd's "o".  
- The curves are reduced to straight segments within half a source pixel, about an eighth of a pixel at the header's size;
  the SVG is 5 KB, against 80 KB for the header's previous wordmark.  
- The viewBox is cropped to the ink (1231 × 305), and the SVG is saved as `brand-wordmark-10.svg` beside the PNG.  
- In the header it replaces the previous wordmark with no change to the sizing rules:
  - above 640px it is 40px tall, so 161px wide (the previous one was 247px wide);
  - on phones it is 177px wide, as before, so 44px tall (the previous one was 29px tall).  
- The dark scheme already recolours these three inks (green and red to their tokens, black to the on-surface colour), so nothing else changes.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 15:38.  

| Change | File and line | What to edit |
|---|---|---|
| The header's wordmark | `src/public/app.js:224-229` | the `<svg class="brand-wordmark">` element |
| The traced SVG | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-10.svg` | the whole file |
| Wordmark size above 640px | `src/public/site.css:45-49` | `.brand-wordmark` `height` |
| Wordmark size on phones | `src/public/phone-m3.css:11` | `.brand-wordmark` `width` |

- Edge, signed out:
  - at 1300, 900 and 641px the wordmark is 161 × 40 beside the logo;
  - at 430px it is 177 × 44, and the Search icon, Log In and the menu button fit;
  - at 360px the header is cropped at the right, as before: the page's minimum width is 480px, so narrower windows scroll sideways.  
- The PNG and the SVG, rendered one above the other and zoomed 2×, match.  
- Tests (written, not run): `tests/tab-bar-assets.test.ts` the wordmark's inks (now three), its viewBox, its three even-odd paths and the green token.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK180 Touching Wordmark Rebuilt With Tighter Vote  
[X] Resolved  
[ ] Run Tests  

The feedback is that the last word mark was too funky.  

We are going back to the SVG from before TWEAK176  
`brand-wordmark-touching-01.svg`   

I like the idea that you can regenerate it from the fonts, spacing and colors  
rather than tracing a bitmap.  

Relative to the SVG in `brand-wordmark-10.svg`,  
- reduce the height of "vote" slightly until the "v" is the distance from the baseline to the bottom of the "P" in "Poll".  
- reduce the letter spacing of "vote" to about half of what it is now.  
- reduce the spacing between "d" and "P" to abouyt 75% of what it is now.  
- double the spacing between "o" and "t" in vote 
- move the "." so that it is half way between the bottom of the last "l" in "Poll" and "v" in "vote" 

The TM is perfect as it is. 

### RECOMMENDATION

- Rebuild `brand-wordmark-touching-01.svg` from the fonts with the same settings, and apply the five changes to it.  
  The changes are measured against touching-01, not `brand-wordmark-10.svg`: in the traced wordmark .vote's letters already touch, so halving their spacing or doubling the o-t gap only makes sense on touching-01.  
- "The bottom of the P" is read as the bottom of P's bowl, where it meets the stem:
  .vote's x-height becomes that height, 106.5 units instead of 112 (cap height 250), a slight reduction, so the v's top lines up with the bowl's bottom.  
- .vote's gaps, measured between the letters' ink:
  v-o 12.1 → 6.1 and t-e 13.2 → 6.6 (half);
  o-t 12.6 → 25.2 (double).  
- The d-P gap, the nearest ink distance between the slanted letters: 25.7 → 19.3 (75%).  
- The dot is centred between the last l's ink and the v's ink, over the dot's own rows.  
- The TM, Crowd's touching letters, the slant, the colours and Poll are unchanged.  
- The result is `brand-wordmark-touching-02.svg` (1310 × 269), and it replaces the traced wordmark in the header with no change to the sizing rules:
  195 × 40 above 640px, 177 × 36 on phones.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 16:03.  

| Change | File and line | What to edit |
|---|---|---|
| The header's wordmark | `src/public/app.js:224-232` | the `<svg class="brand-wordmark">` element |
| The wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-touching-02.svg` | the whole file |
| Its generator | `wordmark6.py` in the session scratchpad (with `wordmark5.py` and `wordmark.py`) | `dpscale`, `votespace`, `otscale` and the touching-01 settings, as `name=value` arguments |

- Rendered under touching-01, the five changes show as asked.  
- Edge, signed out: at 1300 and 430px the header fits as before.  
- Tests (written, not run): `tests/tab-bar-assets.test.ts` the wordmark's three inks, its viewBox and its four paths.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK181 Narrower O-T Gap And The Earlier Logo Height  
[X] Resolved  
[ ] Run Tests  

Almost perfect.  
Just a bit too much space between the "o" and "t" 

![alt text](image-74.png)   

When setting it in the header,  
Can you determine what the height was of the previous logo?  
If so, use that.  
Currently, it appears taller than before.   

### RECOMMENDATION

- The o-t gap becomes 1.5× touching-01's (12.6 → 18.9 units) instead of 2× (25.2);
  everything else in touching-02 is unchanged.  
  The result is `brand-wordmark-touching-03.svg` (1304 × 269).  
- "The previous logo" is the wordmark in the header before TWEAK179 (the last commit's), which was 40px tall above 640px and 177px wide on phones.  
  Rendered side by side, its Poll (P's top and the l's ascenders down to the baseline) fills 343/400 of its box, and the new one's 375/400.  
  So the new wordmark is sized so Poll is as tall as before:
  - above 640px, 36.5px tall (was 40px), Poll 34.2px;
  - on phones, 26px tall (was 177px wide, so 36px tall), Poll 24.4px, against 24.6px before.  
- The phone rule now sets the height rather than the width, so a later change to the wordmark's width keeps its height.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 18:24.  

| Change | File and line | What to edit |
|---|---|---|
| The header's wordmark | `src/public/app.js:224-232` | the `<svg class="brand-wordmark">` element |
| The wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-touching-03.svg` | the whole file |
| Its generator | `wordmark6.py` in the session scratchpad | `otscale=1.5` |
| Size above 640px | `src/public/site.css:45-49` | `.brand-wordmark` `height` |
| Size on phones | `src/public/phone-m3.css:11` | `.brand-wordmark` `height` |

- Edge, signed out: at 1300px the wordmark is 177 × 37;
  at 430px it is 126 × 26, and the header fits.  
- Tests (written, not run): `tests/tab-bar-assets.test.ts` the new viewBox and the 36.5px height;
  `tests/phone-sheets.test.ts` the phone height.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK182 Bold Vote, Larger TM And A Wider Phone User Name  
[X] Resolved  
[ ] Run Tests  

It looks like the ".vote" need to be bold.  
And the "TM" needs to be larger by about 50%. 

And just on the phone, follow the requests in this image:  
![alt text](image-76.png)

### RECOMMENDATION

- The wordmark (`brand-wordmark-touching-04.svg`, 1397 × 269):
  - .vote in bold, Oswald 700 like Crowd and Poll, at the same x-height (the bottom of P's bowl);
  - .vote's gaps kept at the values approved in TWEAK181 (v-o 6.1, o-t 18.9, t-e 6.6 units), since halving the bold letters' own gaps would have left them almost touching;
  - the dot, now the bold dot, still centred between the last l and the v;
  - the TM's cap height 66 units instead of 44 (1.5×), its top still level with the capitals' tops.  
  The height rules are unchanged, so the wordmark is 190 × 37 above 640px and 135 × 26 on phones (wider than before, for the bold .vote and the larger TM).  
- On phones (640px and narrower):
  - the header's left and right edges 8px instead of 10px;
  - for a member, the Create Poll / name / avatar group takes the row's spare width, right-aligned, and the name's 125px cap is removed;
    so the name uses the spare width (up to two lines, as before), and Search sits 10px after the wordmark, where the spare width used to open up.  
  A guest's header is unchanged: the spare width still sits before Search and Log In.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 18:43.  

| Change | File and line | What to edit |
|---|---|---|
| The header's wordmark | `src/public/app.js:224-232` | the `<svg class="brand-wordmark">` element |
| The wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-touching-04.svg` | the whole file |
| Its generator | `wordmark6.py` in the session scratchpad | `votewght=700 tmcap=66 vogap=6.1 otgap=18.9 tegap=6.6` (`otscale=1.5`) |
| Phone header edges | `src/public/phone-m3.css:8` | `#site-header` `padding-inline` |
| The member's group takes the spare width | `src/public/phone-m3.css:28` | `.site-header > .header-actions:has(#header-username)` |
| The name's width cap | `src/public/phone-m3.css:37` | `#header-username` `max-width` |

- Edge, signed in with a long name:
  - at 520px Search is 10px after the wordmark and the name is 154px wide (was 120px, with 46px of space before Search);
  - at 430px nothing is spare, so Search was already beside the wordmark, and the name is 69px wide (75px before, as the wordmark is 9px wider).  
- Edge, signed out: at 430px the header is as before, and at 1300px it fits.  
- Tests (written, not run): `tests/tab-bar-assets.test.ts` the new viewBox;
  `tests/phone-sheets.test.ts` the 8px edges, the member's group rule and the name's width.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK183 Phone User Name Fills The Spare Width  
[X] Resolved  
[ ] Run Tests  

Since the username field now should fill the available space  
is the username rendering in this image expected?

![alt text](image-77.png)

### RECOMMENDATION

- Only partly expected.  
- Not expected: the name's box stopped short of the spare width.
  The member's group took the spare width, but the name and avatar inside it kept their own size, so at a 480px-wide header the name was 120px wide with 17px unused before it.  
  The fix: the group's user part and the name both grow, so the name's box reaches Create Poll (10px from it): 137px wide at 480px, 72px at 430px.  
- Expected: the space left of the first line.
  The name wraps at spaces and is right-aligned, so a line ends where the next word no longer fits;
  in the image "Thanksgiving dinner is" is 109px, and "one" would need about 25px more than the box has, even after the fix.  
  A long word still breaks inside itself only when it is wider than the box on its own (`overflow-wrap:anywhere`, unchanged).

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 18:49.  

| Change | File and line | What to edit |
|---|---|---|
| The user part grows | `src/public/phone-m3.css:29` | `.site-header > .header-actions:has(#header-username) > .header-user` |
| The name grows | `src/public/phone-m3.css:37` | `#header-username` `flex-grow` |

- Edge, signed in with a long name: at 495px (a 480px header) the name's box is 287-424px, from Create Poll's gap to the avatar;
  at 430px it is 72px wide;
  with a short name the box is as wide and the name sits right-aligned beside the avatar.  
- Edge, signed out at 430px: the header is unchanged.  
- Tests (written, not run): `tests/phone-sheets.test.ts` the user part's rule and the name's `flex-grow`.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK184 Phone User Name 20px Wider  
[X] Resolved  
[ ] Run Tests  

In DevTools, for a phone, I can see that the header-username field is shifted to the right.  
If that isn't the problem, please make the field 20px wider.  
![alt text](image-78.png)  

Or maybe the problem is that the "Create Poll" field can be narrower. 

Here is the screenshot at desktop widths,  
the field can also get 20px wider.  
As seen in this screenshot:  
![alt text](image-79.png)

### RECOMMENDATION

- The name's box is not shifted: it starts right after the space that follows Create Poll, and ends at the avatar.  
  That space is 20px, Create Poll's own 10px right padding plus the header's 10px gap, and the name has 10px of padding before the avatar (the green band in DevTools).  
- The 20px for the name's text comes from those three spaces:
  - Create Poll loses its 10px right padding, so it is 10px narrower;
  - the name starts 5px after Create Poll instead of 20px;
  - the name's padding before the avatar is 5px instead of 10px.  
  The box is 15px wider, and the text inside it is 20px wider.  
- The same phone rules apply up to 640px, so the wider window in the second image gains the same 20px.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 19:03.  

| Change | File and line | What to edit |
|---|---|---|
| The name 5px after Create Poll | `src/public/phone-m3.css:28` | `.site-header > .header-actions:has(#header-username)` `margin-left` |
| The name's padding before the avatar | `src/public/phone-m3.css:44` | `#header-username` `padding-right` |
| Create Poll's right padding removed | `src/public/phone-m3.css:56-67` | `.header-nav-link` |

- Edge, signed in with a long name:
  - at 495px (a 480px header) the name's box is 152px wide (was 137px), and "Thanksgiving dinner is one of the most important meals" now fits on its two lines;
  - at 430px it is 87px wide (was 72px);
  - at 635px it is 292px wide.  
- Tests (written, not run): `tests/phone-sheets.test.ts` the three changed declarations.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK185 Maximized Notes And Extras Tabs In Matching Colours  
[X] Resolved  
[ ] Run Tests  

The maximized-notes will have the same colors of the poll-notes-body.

The extras-tab items will have exactly the same colors as the Tab Menu on the home page.  
This includes, the current item, clickable items, and disabled items.
Even the background color will be the same.

### RECOMMENDATION

- `.maximized-notes` takes the card notes' two tokens: text `--md-sys-color-on-surface` on `--poll-notes-background`;
  it was `--crowdpoll-color-on-light-control` on `--crowdpoll-color-light-control`.  
  The new pair is already a Required pair in both schemes (a card's notes), so contrast is covered.  
- The extras tabs (phones only) take the Tab Menu's tokens:
  - the row's background `--md-sys-color-surface` (it was transparent, over the maximized card);
  - a clickable tab `--md-sys-color-on-surface` (was `--md-sys-color-on-surface-variant`);
  - the current tab and its underline `--crowdpoll-color-control`, and a disabled tab `on-surface` at 38%, which were already the same.  
  Their borders, sizes and type are unchanged.  
- The icons' inner glyphs already used `--paper` in both, so they follow.  
- No colour value changes;
  `COLOR-CONTRAST.md` gets a change-log entry.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 20:24.  

| Change | File and line | What to edit |
|---|---|---|
| The maximized notes | `src/public/pollCard-m3.css:562-574` | `.maximized-notes` `background`, `color` |
| The extras tabs' row | `src/public/phone-card-m3.css:197-202` | `.extras-tabs` `background` |
| A clickable extras tab | `src/public/phone-card-m3.css:204-226` | `.extras-tab` `color` |
| Change log | `COLOR-CONTRAST.md:213` | the 2026-11-28 entry |

- Edge, Light, a maximized card at 430px:
  - the notes are `#E0E0E0` with black text, as a card's notes;
  - the extras row is white, as the Tab Menu;
  - Read More (current) is the control green, and the disabled Polling History and Who Voted are black at 38%.  
- Tests (written, not run): `tests/phone-sheets.test.ts` compares the extras tabs with the Tab Menu, and the maximized notes with a card's notes.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK186 Extras Tab Row On Outline-Variant With Rounded Corners  
[X] Resolved  
[ ] Run Tests  

My mistake about the background color of the extras tab.  
Let's make the background a fixed --md-sys-color-outline-variant .

Also, please round the corners of the extras-tab row, the same as the outliner of the maximized-notes

### RECOMMENDATION

- In every option, the extras tab row (`.extras-tabs`, phones) gets `background:var(--md-sys-color-outline-variant)` and `border-radius:var(--md-sys-shape-corner-small)`, the maximized notes' corners.  
- The catch: `outline-variant` is the 30% green in Light (`#C0D2C8`) and the 90% green in Dark (`#417959`), and the current tab is `--crowdpoll-color-control`, the 100% green (`#2C6A46`) in both.  
  On the new background the current tab's label is 4.08:1 in Light (under 4.5) and 1.26:1 in Dark, where it and its underline almost disappear.  
  The clickable tabs are fine: black 13.29:1 in Light, white 5.12:1 in Dark.  

- **Option A** _(recommended)_: the current tab's label and underline in `--md-sys-color-on-surface` (black / white), like the clickable tabs;
  the underline alone marks it.  
  13.29:1 in Light, 5.12:1 in Dark.  
  - Pros: readable in both schemes, no new colour.  
  - Cons: the current tab is no longer green, so it differs from the Tab Menu's current item (TWEAK185).  

- **Option B**: the current tab keeps the green label and underline, on its own `--md-sys-color-surface` (white / black) segment within the row, so it looks exactly like the Tab Menu's current item.  
  6.45:1 in Light, 3.26:1 in Dark (as the Tab Menu's current item is today).  
  - Pros: the current tab matches the Tab Menu.  
  - Cons: a second fill in the row; Dark stays under 4.5.  

- **Option C**: as asked, nothing else changed.  
  - Pros: exactly the request.  
  - Cons: the current tab is 4.08:1 in Light and 1.26:1 in Dark, which breaks the contrast rule.  

### ACCEPTED RECOMMENDATION

Option A, accepted by "tweak a", 2026-11-28 20:32.  

| Change | File and line | What to edit |
|---|---|---|
| The row's background and corners | `src/public/phone-card-m3.css:197-204` | `.extras-tabs` `border-radius`, `background` |
| The open tab's label | `src/public/phone-card-m3.css:229` | `.extras-tab.is-active` `color` |
| The open tab's underline | `src/public/phone-card-m3.css:230-239` | `.extras-tab.is-active::after` `background` |
| Change log | `COLOR-CONTRAST.md:213` | the 2026-11-28 entry for the extras tab row |

- Edge, a maximized card at 430px:
  - Light: the row `#C0D2C8` with 8px corners, the open tab and its underline black, the disabled tabs black at 38%;
  - Dark: the row `#417959`, the open tab and its underline white, the disabled tabs white at 38%.  
- Tests (written, not run): `tests/phone-sheets.test.ts` the row's background and corners, the labels and underline in `on-surface`, the disabled colour still the Tab Menu's.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK187 Return Reveals The Check Your Inbox Line  
[X] Resolved  
[ ] Run Tests  

![alt text](image-80.png)

### RECOMMENDATION

- The "Check your inbox…" line is the status line under the Email a login link button, below the email field;
  on a phone, with the keyboard up, it appears out of sight.  
- Two changes:
  - every card action (`CardShell.addAction`) scrolls its status line into view, smoothly and only as far as needed, once its outcome is written:
    on Login and Create Account this covers "Check your inbox…" and the error lines;
    on Profile, Accept Terms, Confirm Log In and the invitation card it does nothing when the line is already in view;
  - Return in the Login and Create Account email fields takes the focus off the field, so the phone keyboard goes away and the page is its full height again.  
- Clicking the button itself is unchanged, apart from the scroll.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 20:41.  

| Change | File and line | What to edit |
|---|---|---|
| Outcome line scrolled into view | `src/public/cardShell.js:151-155` | `addAction` `restore` |
| Return puts the keyboard away (Login) | `src/public/loginCard.js:316-321` | the form's `submit` listener |
| Return puts the keyboard away (Create Account) | `src/public/createAccountCard.js:227-232` | the form's `submit` listener |

- Edge, 430 × 500, the email field at the bottom of the window:
  after Return the page scrolls by 138px, "Check your inbox — click the link we sent you to log in." is at 465-485px, inside the window, and the field no longer has the focus.  
- Tests (written, not run): `tests/client-login-card.test.ts` Return blurs the field and scrolls the status line with "Check your inbox" into view.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK188 Hourglass 25% Shorter  
[X] Resolved  
[ ] Run Tests  

Make the "hourglass" animation last 25% less.

### RECOMMENDATION

- The hourglass is in the "Logged in as" snackbar, and its sand runs for exactly as long as the snackbar is shown: one constant, `SIGN_IN_NOTICE_MS`, sets both.  
- It goes from 6000 to 4500 ms (25% less), so the snackbar leaves as the last sand falls, as before.  
  Shortening the animation alone would leave an empty hourglass on screen for 1.5 s.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 20:42.  

| Change | File and line | What to edit |
|---|---|---|
| The notice's and hourglass's time | `src/public/app.js:661` | `SIGN_IN_NOTICE_MS` |

- Tests (written, not run): `tests/client-sign-in-notice.test.ts` the timer and the hourglass's `--m3-snackbar-timer` at 4500 ms.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK189 Even Spacing In Vote  
[X] Resolved  
[ ] Run Tests  
![alt text](image-81.png)

### RECOMMENDATION

- The o-t gap goes from 18.9 to 6.3 units, the average of the v-o (6.1) and t-e (6.6) gaps, each measured as the nearest distance between the letters' ink.  
- Nothing else in the wordmark changes;
  it is `brand-wordmark-touching-05.svg` (1385 × 269), 12 units narrower.  
- The height rules are unchanged: 188 × 37 above 640px, 134 × 26 on phones.

### ACCEPTED RECOMMENDATION

Accepted automatically (single recommendation), 2026-11-28 20:50.  

| Change | File and line | What to edit |
|---|---|---|
| The header's wordmark | `src/public/app.js:224-232` | the `<svg class="brand-wordmark">` element |
| The wordmark | `specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-touching-05.svg` | the whole file |
| Its generator | `wordmark6.py` in the session scratchpad | `otgap=6.35` (with `votewght=700 tmcap=66 vogap=6.1 tegap=6.6`) |

- Rendered at 400px tall, .vote's four letters are evenly spaced.  
- Edge: the header fits at 1300 and 430px.  
- Tests (written, not run): `tests/tab-bar-assets.test.ts` the new viewBox.  
- The changed files parse, and `tsc --noEmit` is clean.

## TWEAK190 <short title here>  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
