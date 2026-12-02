# UI Contract: Voting Face and Voting Instructions

What the pages, the test suites and other scripts may rely on. Every item is checked by a client suite
([research.md](../research.md) R16). V-numbers are stable references for tasks and tests.

## Poll card front face

- **V1** No element `.vote-btn` exists in any card, on any page.
- **V2** `.card-front .actions` holds `.live-link` and the three messages (`.poll-closed-message`,
  `.poll-editing-message`, `.poll-state-message`) and nothing else; there is no `.poll-blocked-message` (V35).
- **V3** When a vote can be cast (`mayOpenBallot()`), every `.results-list > .result-row` has `role="button"`,
  `tabindex="0"`, `aria-label="Vote: <label>"` and class `is-votable`; otherwise it has none of them.
  `.more-row`, `.show-all-row` and `li.add-own-item` never have them.
- **V4** A click, Enter or Space on an `.is-votable` row runs `openBallot(<its choice id>)`
  ([data-model.md](../data-model.md), *Opening*). A guest goes to `/login`.
- **V5** On a non-votable card a `.result-row` click does what it does today (phone layout: open the maximized
  results; wide: nothing).

## Opening the voting face

- **V6** `opts.onMaximize(pid, { face: 'vote', choice: <id> })` when the ballot opens maximized (`choice: null` when the
  results list leaves choices out);
  `tabs.js` passes `choice` to `card.showVoteFace(choice)`.
- **V7** `card.showVoteFace(choiceId?)`: with `choiceId`, voted or not, the row
  `.voting-list > .vote-row[data-choice-id="<id>"]` is `.is-selected`, is `document.activeElement`, and lies inside the
  visible part of its scroll area (compact) or of the window below the fixed chrome (maximized). A bar click passes no
  `choiceId` while the results list ends in `.more-row` or `.show-all-row[aria-expanded="false"]`.

## Voting Instruction

- **V8** Each face has one `.voting-instruction` block: on `.card-front` immediately after `.poll-notes`; on
  `.card-back` immediately after `.poll-title-wrap`. It is drawn as the notes' box (`--poll-notes-background`, small
  corners, on-surface text). Its `.voting-instruction-text` holds `svg.voting-instruction-icon` (the FAQ question mark),
  `strong` ("Voting Instructions:"), a space, and one inline `span.voting-instruction-line` per sentence (a voted choice's quoted label inside it is an
  `em.voting-instruction-choice`, in italics); then a
  `button.voting-instruction-more`.
- **V9** `.card-front .voting-instruction` and `.card-back .voting-instruction` are shown whenever the card is not a
  placeholder, before and after a vote; after a vote the front's "how" sentence speaks to a voter (data-model row 4a/4).
- **V10** `button.voting-instruction-more` is `hidden` unless the text overflows its clamp or the block is
  `.is-expanded`; its text is `read more...` when collapsed and `read less` when expanded; a click toggles
  `.is-expanded` and never maximizes or flips the card. While collapsed and overflowing the text carries `.is-clipped`
  (last line cut to three quarters of its width, `max(25%, 92px)` kept for read more, as the notes; TWEAK129). The button is styled as `.poll-notes-more` (both bold, weight 700), hover white on
  `--crowdpoll-green-100-percent`.
- **V11** `window.PollCard.votingInstructionLines(poll, viewer, face)` (`face` is `'front'` or `'voting'`) returns the
  non-empty sentences of the data-model tables, as strings, in the order how to vote, dates, who may vote; each face
  holds one `span.voting-instruction-line` per returned sentence and no more.
- **V12** No `.multi-help` element exists.

## Cast

- **V13** `.submit-vote-btn`, `.top-submit-btn` and `#voteBar .vote-bar-submit` are `disabled` exactly when the
  selection equals the baseline or a blocked reason applies.

## Discard dialog

- **V14** `window.DiscardDialog.ask({ headline, text, actions, escapeValue, backdropValue })` → `Promise<value>`; it renders
  `.modal-backdrop > .modal[role="alertdialog"][aria-modal="true"]` with `.modal-headline`, `.modal-text`,
  `.modal-actions > button.modal-action` in the order given; Tab cycles inside it; Escape resolves `escapeValue`;
  a backdrop click resolves `backdropValue` when given and otherwise does nothing; focus starts on
  the first action and returns to the opener. A second `ask` while one is open returns the same
  promise.
- **V15** The card's dialog: headline `Discard vote?` (one selected) / `Discard votes?`; text
  `Your new vote has not been cast yet. Do you want to cast this vote?` / `Your new votes have not been cast yet. Do
  you want to cast these votes?`; actions `Discard vote` / `Discard votes` then the Cast button's current label
  (`Cast this vote` or `Cast these votes`), the latter with class `modal-primary`. When nothing is selected (the Cast
  label is `Remove vote`): headline `Discard change?`, text `Your vote has not been removed yet. Do you want to remove
  it?`, actions `Keep my vote` (value `discard`) then `Remove vote` (`modal-primary`).
- **V16** `card.hasUnsavedChoices()` and `card.confirmLeave()` → `Promise<boolean>` (true: go on leaving).
- **V17** The dialog opens from `.back-btn`, `.top-back-btn`, `#voteBar .vote-bar-back`, the maximize button while
  maximized (Minimize), `#maximizedBack .maximized-back`, Escape on the maximized view, and the browser's back on the
  maximized view; never from a flip the site forces.
- **V18** The admin page's dialog is unchanged: `Discard changes?`, `Your edits will be lost.`, `Keep editing`,
  `Discard`.

## Selected rows

- **V19** A `.vote-row.is-selected` has a background of `--bar-fill-selected` (Light) / `--bar-fill-selected-dark`
  (Dark) and its label, radio border, dot and check use `--crowdpoll-on-selected-choice` (`#FFFFFF`).

## Wording and sizes

- **V20** (TWEAK116) The add-your-own panel reads "This poll allows you to add your own choice.", labels its field
  `New Poll Choice`, and its placeholder is `enter your choice here`; the button reads `Add your own choice`.
- **V21** `POST /api/polls/:pid/choices` refused for language answers `422`
  `{ "error": "The added choice uses language that is not permitted.", "code": "UNACCEPTABLE_LANGUAGE" }`.
- **V22** Phone layout: every `.vote-row.is-phone` is 48px tall; wide-layout rows are sized as today.
- **V23** `li.add-own-item` has an 8px corner radius, 10px in the phone layout.
- **V25** After a bar click on a grid card opened its ballot maximized, a successful Cast (any Cast copy) or a turn back
  (any `.back-btn` copy, once `confirmLeave()` lets it go) calls `onMinimize`, so the card is back in the grid; a card maximized by the viewer first stays maximized. A refused cast
  stays on the ballot.
- **V26** On a maximized card outside the phone layout, `.maximized-space-right > .maximized-instruction` (first after
  the extras tabs) is shown and holds `.maximized-instruction-title` (the icon and "Voting Instructions:") and one
  `.maximized-instruction-line` per sentence, split after a sentence-ending period and never inside a choice label,
  built from DOM nodes (`panelInstructionLines`), worded with `place = 'panel'` (no "below"); a flip rewrites it for
  the face shown; both card `.voting-instruction` boxes are hidden. Minimizing empties and hides it; the phone sheet
  hides it.
- **V27** Outside the phone layout, measured with every panel in `.maximized-space-right` (order: instruction, voters,
  graph, notes), the first panel with the card's part beside it (`card bottom − panel top`, within 0 and the card's
  height) ≤ 25% of the card's height, and all panels after it, are children of `.maximized-space-below` (full width, hidden while
  empty); the rest stay in the right column. A right column already wrapped under the card moves nothing. Minimizing
  leaves `.maximized-space-below` empty.
- **V59** Maximized above the phone layout (on every device from TWEAK115; a phone's maximized card opens the grid's `.voting-instruction-float` instead, as V54, since TWEAK141), a `.voting-instruction` box's "read more..." adds `is-expanded` and `is-closable`, hides the button and shows `button.voting-instruction-close` ("Close Voting Instructions", built by `instructionCloseButton()` like the panel's X); it never reads "read less". The X removes both classes, hides itself and restores "read more...". `pollCard-m3.css` gives it the `.voting-instruction-float-close` rules, the text the panel's 44px × 22px right float, the box `padding-right:6px`, and no room for read less (TWEAK101).
- **V60** (TWEAK116) While `showsAddOwnRow()`, every card on every device, grid and maximized, both faces, shows `button.add-own-btn` ("Add your own choice", styled with `.more-row`) first in the bars' foot row `li.more-item`: on the results face beside More choices / Show all (at its right), else alone; on the voting face alone, after the last ballot row; on a maximized card (every device, both faces) it is instead alone in `li.more-item.is-top-row` above the first bar, at the right, and its panel opens just under it (TWEAK126). Above phones the foot row is 32px, 4px under the last bar, and its room is reserved before the bars are sized (`capacity`, `fitting`, the layouts' reserve); there is no `li.add-own-item`. The button opens `.add-own-float` (role dialog, "Add your own choice") in the card's `.card-viewport`, laid out and dragged as `.voting-instruction-float` (`placeFloatPanel`, `wireFloatDrag`), its bottom on the bottom of the face's last bar (`lastBarBottom()`), clamped to the card; it holds `.add-own-field` (`label.add-own-label` for `input.add-own-input`, 35 characters, counter, `.add-own-support` named by `aria-describedby`), then `.add-own-intro` 4px under it (TWEAK123), then `button.add-own-cancel` and `button.add-own-save` (disabled while empty, listed or saving). Save or Enter posts the choice; success closes the panel, shows "Choice added" and focuses the button (or Cast / Maximize once the poll is full); a refusal stays in the panel with the text kept. Cancel or Escape closes it emptied. It closes when the card turns, is maximized or restored, a vote is cast, the card is unmounted, the poll stops taking choices, or another panel opens; while open it holds a compact Voting Center open.
- **V61** (TWEAK125) Every filled button on the poll card (More choices / Show all, Add your own choice, Cast this vote, the add-your-own Save), on grid and maximized cards, in both schemes, on phones and above, shows a 2px ring in its label's colour 3–5px inside its pill at rest; keyboard focus thickens it to 3px (with the focus state layer where the button has one). Outlined Cancel and the icon buttons are unchanged.
- **V62** (TWEAK131) In the phone layout the maximized view starts with `.extras-tabs` (role tablist, "Poll Tab Menu"), `position:sticky` 15px under the tab bar (`--fixed-chrome-height-tabs`, at rest and stuck; TWEAK133), 54px in from the column's left beside the back arrow centred on it, square at the bottom (TWEAK132), holding `.extras-tab` buttons `data-extra` = `results`, `vote`, `graph` ("Voting Trend"), `voters` ("Who Voted"), `notes` ("Articles"), each an icon and `.extras-tab-label`. `maximizedEl.dataset.shown` names the tab shown: `results`/`vote` hide `.maximized-space-right`, the others hide the card. `maximize()` starts on `vote` (`how.face`), `how.open`, else `results`; `syncExtras` disables `vote` unless `card.isFlipped || card.mayVote()` and the others as before; `showExtra` awaits `card.showResultsFace()` when leaving Vote and calls `card.openBallot(null)` for Vote; `followFace` (the card's `onFace`) keeps the tab on the face. Colours: `--crowdpoll-poll-tab-{background,text,icon,active-text,active-icon,active-indicator,disabled-text,disabled-icon}` in both schemes, at the main tab bar's values. Above phones the menu is hidden. TWEAK139: the view starts with `.maximized-actions` instead, sticky where the menu was (15px under the tab bar, 54px in, the back arrow centred on it), holding `.maximized-share` and `.maximized-follow` in `--crowdpoll-color-control` on a transparent background; they copy the shown state, name and `aria-pressed` of the front face's `.share-btn` / `.bookmark-btn` (a `MutationObserver`) and press the shown face's own, which are hidden while maximized. `syncExtras` moves `.extras-tabs` into the shown face's `.poll-title-wrap` (the back's on `vote`), which loses its bottom padding and draws a 2px `--md-sys-color-on-surface` rule; `restore()` puts it back after `.maximized-actions`. On `graph`, `voters` and `notes` the front face shows only its `.poll-title-wrap` and, in its body, `.maximized-space-right`: `placeSections` (from `syncExtras` and `arrangePanels`) moves the column into the front face after its head in the phone layout, and back after `.col-rule` outside it and on `restore()` (TWEAK140).
- **V58** On a phone, the maximized view's back arrow sits `top:6px` inside its bar (`phone-m3.css`), and `.maximized-card-grid` has `padding-top:12px` (`phone-card-m3.css`), 12px between the tab bar and the card's top (TWEAK95).
- **V57** On every device, the front face's `.poll-notes` and `.voting-instruction` have 8px less left padding: `padding-left:6px` (`pollCard-m3.css`, was 14px) and `8px` on a phone (`phone-card-m3.css`, after its own padding rules, was 16px); their right padding stays 0 and they stay in line with the title and bars; the voting face's box and the floating panel are unchanged (TWEAK94 Option B, TWEAK96).
- **V56** A Voting Instruction's string parts are written by `instructionTextNodes(text)` in all three places (the box, `.maximized-instruction-line`, `.voting-instruction-float`): text nodes, with each match of `INSTRUCTION_BOLD` (case-insensitive: Cast these votes, Cast this vote, Remove these votes, Remove this vote, click|tap a bar, click|tap one of the other choices, select one or more of the <n> choices, select one of the <n> choices, select a choice, You voted, Private Poll, Public Poll (TWEAK105), `view` as a word, and the `vote` of "may vote in") in a `strong.voting-instruction-bold`; a choice label's `em` is never searched; no `innerHTML` (TWEAK92, TWEAK99). `PollCard.votingInstructionRuns(poll, viewer, face, place)` gives the same sentences as runs `{ text, bold?, choice? }`, from which `devScripts/generateVotingInstructions.ts` writes Markdown (TWEAK99).
- **V55** A card's foot (`.card-foot`) is one inline run on every device: `.card-foot-row` is `display:contents`, and `.poll-totals`, `.poll-voted`, `.poll-vote-notice` and `.poll-listed-because` are inline, left-aligned and free to wrap (no ellipsis on a phone). `markFootFollowers()` (a MutationObserver on the foot) gives every shown, non-empty part after the first `.is-foot-follower`, whose `::before` is a bullet (`\2022`, upright, 0.4em each side); the parts keep their colours and faces (TWEAK87).
- **V54** On every device (TWEAK115; the panel's rules are in `pollCard-m3.css`), a grid card's Voting Instruction box keeps the shared 1.75 lines (TWEAK129) (`line-clamp:2`, the last cut to half by `is-clipped`; TWEAK91); its "read more..." opens `.voting-instruction-float` (role dialog, "Voting Instructions") in the card's `.card-viewport`, outside `.card-flip`: in the phone layout edge to edge across the viewport, above it as wide as the card (`left:0`), its bottom on the bottom of the shown face's `.voting-instruction` box (`instructionBoxBottom()`, clamped to the card; TWEAK98), placed so again when `.card-flip` gains or loses `is-flipped` and when its `transform` transition ends (`alignInstructionFloat()`, TWEAK103), the whole grid instruction of the face shown, built from DOM nodes, with a 24px round `.voting-instruction-float-close` X in `--crowdpoll-color-control` / `--crowdpoll-color-on-control`. Dragged up and down by pointer, clamped to the card; it scrolls with the card, stays open when the card turns to its voting face and across a vote, and closes when the card returns to its front (TWEAK104). Its X, `setMaximized(true)`, `unmount()` or another card's panel closes it; the card's viewport gets `.has-instruction-float` while it is open (TWEAK86), which raises it over the cards below (the box stays shown, TWEAK98); the panel's padding is `8px 6px`, the X sits `6px` from its top and right, and a right float on `.voting-instruction-float-text::before` keeps the first lines clear of the X, ending them 20px to its left (TWEAK90). Every `.voting-instruction-icon` (box, maximized, panel) is a `--crowdpoll-color-alternate-control` circle with an `--crowdpoll-color-on-alternate-control` question mark (TWEAK88).
- **V53** In the maximized view (the panel, or a phone's maximized card), on both faces, after a changeable vote the how sentence is "You voted: <voted>. To change your vote, <verb> one of the other choices, followed by \"Cast this vote\"." on a single-choice poll and "You voted: <voted>. To change your vote, <verb> one or more of the <n> choices, followed by \"Cast this vote\"." on a multiple-choice poll, then "Or <verb> \"Remove this vote\" if you are removing your selection." on a Dynamic-Vote poll and, on a multiple-choice poll, its two closing sentences (`votingHowLine`, TWEAK85).
- **V52** After a changeable vote, every Voting Instruction opens "You voted: <voted>." (front and voting face, grid or maximized; "You voted." when no recorded choice is left); on a grid card of a single-choice poll whose front shows every bar it reads "You voted: <voted>. To change this, select a choice below, followed by \"Cast this vote\". You may change your vote any number of times until voting closes." A Final-Vote poll keeps "You have already voted for <voted>." (`votingHowLine`, `votedForParts(poll, ': ')`, TWEAK84).
- **V51** On a phone, the notes' and the Voting Instruction's "read more…" / "read less" sit 4px above their box's bottom (`bottom:4px` in `phone-card-m3.css`, 2px lower than before; TWEAK83).
- **V50** Every Voting Instruction (a card's front and voting face, grid or maximized, and the maximized view's panel, on every device) is set in `--crowdpoll-voting-instruction-font`, the labels' face (`--crowdpoll-branding-labels-font`, Carlito), at weight 400 and no tracking; its size, line spacing and box stay the notes' (TWEAK81, TWEAK82).
- **V49** Wherever the Voting Instruction sends the viewer to a bar, it reads "<Verb> a bar below." (\"To change your vote, <verb> a bar below.\" after a vote), never "one of the bars" (`votingHowLine`, TWEAK80).
- **V48** On a grid card of a single-choice poll whose front shows every bar (no More choices row), after a changeable vote the front's how sentence is "You voted: <voted>. To change this, select a choice below, followed by \"Cast this vote\". You may change your vote any number of times until voting closes." (V52): the bar tapped opens the ballot with that choice selected (`votingHowLine`, TWEAK79).
- **V47** On a private poll shared by link, the Voting Instruction's who sentence is "This is a Private Poll: only those who have been sent the link may vote in or view this poll." (`votingWhoLine`).
- **V46** On a touch-only device the Voting Instruction's verb is "tap" ("Tap a bar below.", "Then tap \"Cast this vote\"."); with a mouse it stays "click". The add-own field's "then press ↵" names a key and is unchanged.
- **V45** In the phone layout, a card front's action row (`.actions`: Live Results and the closed, editing and state messages) takes no room when none of its items is shown (`phone-card-m3.css`), so a grid card ends 12px under its bars with its foot; the row keeps its 48px minimum whenever an item shows.
- **V44** Outside the phone layout, a maximized ballot of ten or more choices shows its top row (`.actions--top`: Cast and the turn-back button) only when the bottom Cast row would be below the window once the card's top sits under the fixed chrome (`CARD_TOP_GAP`), not counting the top row's own height (`bottomRowFitsWindow` in `pollCard.js`); it is re-decided on every render, including a resize.
- **V43** The Voting Instruction's line spacing has its own tokens in `m3-tokens.css`: `--crowdpoll-voting-instruction-poll-grid-line-height` (grid cards, phones included) and `--crowdpoll-voting-instruction-maximized-line-height` (the maximized card and the panel's `.maximized-instruction`), each defaulting to the matching notes token, so the notes and the instruction can be spaced apart independently; the maximized one is set apart at `1.5` (TWEAK117). On the maximized card the notes are the `.maximized-notes` panel, spaced by `--crowdpoll-notes-maximized-line-height` (TWEAK118). Every rule turns a line-height token into a length by `* 1em` and nothing else, so each token is the spacing it shows.
- **V42** The voting face has no `.card-foot` (no `.poll-totals`, `.poll-anonymous` or `.poll-ballot-rules`); its bar list's bottom margin is 8px (`pollCard-m3.css`), 6px in the phone layout (`phone-card-m3.css`). The front's foot is unchanged.
- **V41** In the phone layout the space around the cards is 2px less than before: the container's side padding is 14px (`phone-m3.css`), its top padding is 18px below the fixed chrome (`header-fixed-m3.css`), and the gap between cards is 14px (`phone-card-m3.css`, `--card-gap` in `single-column-m3.css`); the header and the Tab Bar are unchanged.
- **V40** Above the phone layout, on a page with a Tab Bar (`body.has-tab-bar`), the space between the Tab Bar's bevel and the content below it is 14px: the bar has no bottom margin and `.container`'s top padding is `14px + --tab-bar-bevel-height` below the fixed chrome (`header-fixed-m3.css`); pages without a Tab Bar and phones keep their 32px and 20px.
- **V39** The Tab Bar's Refresh icon (`#refreshBtn`, `.tab-refresh--icon`) is not shown at any width; it stays in the page, and the kebab menu's Refresh presses it and copies its wait. From 900px down the row under the Tab Bar is kept only while the maximized view's Back shows.
- **V38** Above the phone layout the home page's container (`.home-container`) has no side padding, so the card grid and the maximized view reach the page's edges up to 1280px; the other pages' `.container`, the header, the Tab Bar and the footer keep their insets, and phones keep their own padding.
- **V37** Above the phone layout `.card-grid` is `repeat(auto-fill, minmax(350px, 1fr))` with a 14px gap across and down (`tabs.css`): a card is never narrower than 350px; on the home page (V38) the grid has three columns from a 1078px page, two from 714px, and one below.
- **V36** Outside the phone layout the header's Log In button (`.header-actions .btn-header-ghost`, and `.btn-header-primary` beside it) is 36px tall at every width, the height of the Search field (V32); `header-single-row-m3.css` carries no comment.
- **V35** A logged-in viewer who may not vote (`instructionViewer()` gives `mayVote: false` and `blockedReason`, from
  `viewerBlockedReason()`) has that reason as the first `.voting-instruction-line` on both faces and in the panel,
  unless the poll is `CLOSED`; `votingWhoLine` gives nothing for them.
- **V34** `.header-user .avatar-btn-chevron` is hidden at every width; `.avatar-btn-menu-icon` shows instead, 24px outside the phone layout (20px in it, `phone-m3.css`).
- **V33** On a grid card after a changeable vote, the front's how sentence is "You voted: <voted>. To change your vote, <verb> a bar below. Then change your selection[s] followed by \"Cast this vote\". You may change your vote any number of times until voting closes." (`<verb>` click or press; "selection" on a single-choice poll, "selections" on a multiple-choice poll), with or without a More choices row; on a single-choice poll showing every bar, see V48.
- **V32** Outside the phone layout the header's `.header-search` is 36px tall (was 40px), its `.search-icon-btn` and `.header-search-clear` 36px square; `html[data-header-fit~="search-icon"]` still sizes the icon-only search by `--header-search-icon-size`.
- **V31** `.poll-notes-more` and `.voting-instruction-more` have `letter-spacing:calc(var(--md-sys-typescale-label-medium-tracking) * 0.75)` (0.375px).
- **V30** On a grid card, `syncVotingInstruction` passes `place` `'hidden'` for the front when `resultsHideChoices()` (a
  `.more-row` is drawn); `votingHowLine` then gives FR-032's wording before a vote, and the usual wording after one.
- **V29** Maximized outside the phone layout, `.results-list` holds one `.result-row` per choice and no `.show-all-row`
  or `.more-row`, whatever the count, the shares or `{ choices: 'voted' }`.
- **V28** While maximized, `votingHowLine(…, place)` with `place` `'panel'` or `'maximized'` gives both faces the same how
  sentence (FR-030); the Cast button's removal label is `Remove this vote` for a one-choice recorded vote and
  `Remove these votes` for more (`BALLOT_WIDTH_LABELS.removal` is the longer); the discard dialog's action keeps
  `Remove vote`. A final vote already cast reads alike on both faces, there and on the grid: "There are <n> choices." is
  never given.

## Pages

- **V24** `index.html` loads `discard-dialog-m3.css` right after `tabs-modal-m3.css`, and `discardDialog.js` before
  `pollCard.js`; `admin.html` loads `discardDialog.js` before `adminCard.js`.
