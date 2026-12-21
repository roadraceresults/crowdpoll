# CrowdPoll

A real-time opinion-poll site with passwordless login, built in TypeScript with Express,
PostgreSQL and [BetterAuth](https://better-auth.com). Visitors browse polls on a
nine-tab home page (Home; **Your Polls**, a dropdown of Polls You Voted In, Polls You Created, Private Polls Shared
With You, Polls You Are Following and Live Results; **Popular**, a dropdown of Trending and Newest; and Search — each
with its own icon, under a rule that runs the full width of the window), vote
once per poll (or change their vote on a poll that allows it), follow the polls they care about,
and follow up to five polls update live. Administrators create, edit, screen and moderate polls. Login emails a
four-character code that is easy to remember, such as `BOOK` or `7CAT`, and a one-time login link (no passwords, ever), or goes through Google, Apple, Microsoft or Amazon: `ENV_SIGNIN_METHOD`
chooses the email link alone (`native`), the providers alone (`oauth`) or both.

The site is built to hold a million concurrent visitors over a quarter of a million polls on a
small autoscaled fleet: nothing a visitor does refreshes on its own except the Live Results
tab, every kind of request has a per-visitor floor, the fleet stretches those floors under
load in a fixed order (searches first, votes never), votes are accepted at once and written in
batches, and everything identical for every visitor is served as pre-built objects from a
delivery network.

## For end users

- **Home** — where a logged-in visitor lands: one list gathering, in this order, the polls shared
  with you (10 at most), your own polls (10), the polls you voted in (10), every poll you follow, and
  ten from Trending, each poll once, at its first place. Open polls appear for two months after
  they opened, closed polls for a week after they closed, and polls waiting to open always; drafts,
  rejected and archived polls never do. Each card says why it is listed ("You have been invited",
  "You opened the Link to this poll" (its "Link" underlined, opening Share), "Your poll", "You voted", "Following this poll" after an eye); a poll there
  only because it is trending says nothing. In the grid a card's foot has two columns:
  at the left **Add your own choice**, then the vote count followed by "• Your poll", then "N not yet voted" under
  it; at the right **Show all n choices**, then "You voted" (or the vote notice) and the other reasons, one a line,
  each after a bullet (•). A column without its button starts level with the other's button. A poll still
  Initialized says only "Initialized" there. A maximized card's foot has the same two columns, without the buttons,
  on every device. The list is rebuilt when something
  you did changes it, and at least every two hours; voting on or following a card on Home does not
  move it until you next open Home. Guests do not see the tab, and the avatar menu's first item,
  **Home**, opens it from any page.
- **Trending** — the polls with the most recent votes, first on every visit. Nothing on it
  changes until you press **Refresh**, which is offered once a newer list can exist (10 seconds
  after the last one at most); while it waits, its tooltip says how long is left.
- **Newest** — the public polls opened most recently, newest first (fifty at most); a poll an
  administrator re-opens counts as new, and a poll under edit keeps its place. **Refresh** works
  as on Trending.
- **The Tab Bar's dropdowns** — **Your Polls** and **Popular** each carry a chevron and open a menu of
  their tabs: a click or a tap opens or closes it, as do a tap outside and Escape, and Arrow Down opens it
  from the keyboard; as with the header's menu and the All tabs menu, a mouse over it does not open it. Neither opens a page
  itself; while one of its tabs is shown it carries the bar's indicator, and the menu marks that tab. The
  menu swipes down, uncovered from its top edge, taking 0.8 seconds, and swipes back up faster; the header's
  menu and the All tabs menu open the same way and close at once (each only fades if your device asks for reduced
  motion). Each menu's
  opening and closing times are tokens in `m3-tokens.css` (`--crowdpoll-hamburger-menu-*`, `--crowdpoll-kebab-menu-*`,
  `--crowdpoll-tab-bar-menu-*`, each `-open-duration` and `-close-duration`); a closing time above 0 swipes the menu back up. The All tabs
  menu lists the same sections, each group's tabs under its name, below a row with Refresh at its left and
  Close (an X) at its right; the header's menu also starts with a row holding Close at its right, above a
  line. The admin, profile and settings pages
  show the same bar. Addresses keep the tabs' names (`?tab=your-polls`, `your-votes`, `shared-with-you`,
  `watching`, `trending`, `newest`).
- **Polls You Created**, **Private Polls Shared With You**, **Polls You Voted In** and **Polls You Are
  Following** — the private tabs, under Your Polls. Log in to see them; **Refresh** can be pressed a few times in a row, then once every 5
  seconds, and its tooltip says how long is left while it waits.
  - **Polls You Created** (`?tab=your-polls`) — every poll you created, public and private, in every state, newest first. A
    poll that has not launched shows its state (and why it was rejected) and cannot be voted on.
  - **Private Polls Shared With You** (`?tab=shared-with-you`) — the private polls someone else created that you were invited to, or whose
    link you opened. It has no remove control. Opening a private poll's shared link (`/?PID=…`, from
    **Share** or **Copy poll link**) lists it here; a guest is sent to log in first (or to create an
    account) and returns to the poll, even when the login email is opened in another browser (after
    one click to confirm the login there). Where a link lands is described under **Share**. A poll that is not published yet waits here as a card saying who shared it; it
    becomes the ordinary card once published. Any link to a poll you may not see answers "That poll
    isn't available."
  - **Polls You Voted In** (`?tab=your-votes`) — every poll you voted in, public and private.
  - **Polls You Are Following** — only the polls you chose to follow. Its address keeps the name `?tab=watching`.
- **Human check before logging in** — **Log in**, **Create Account** and an invitation open on a
  "Vote protection" card: tick **I am not a Bot or AI Agent** (it follows your Color Scheme in Site Settings), and the page's own
  card appears in its place. The check runs on CrowdPoll's own servers and sets no cookie; **What this
  safeguard checks** leads to the Privacy Policy's *Bot and AI Agent Detection*. If it fails, the card says so and offers **Try
  again**; if it cannot load within 10 seconds, the login card appears without it. A link from a
  login email needs no check.
- **A public poll's own page** — every public poll that is open or closed has an address of its own,
  `/poll/<id>`, that search engines can read. A guest who opens it, or a shared link to it, sees the
  poll's live card on Trending, maximized; a logged-in visitor goes to the poll as before.
- **Search** — type words in the box and press Enter: titles match first, then subtitles, then
  choices, then keywords and notes; a misspelt title is still found. At most 200 results are shown.
  Before a search, or after the box is cleared, the tab is empty, with no help line. On a phone the box is half
  the page wide, centred just under the Tab Bar.
- **Voting Center** — how you vote depends on the kind of poll:
  - *One choice, and the vote may be changed* (a single-choice Dynamic-Vote poll): click or tap a choice's bar and your
    vote is cast at once, on the card where it is. The bar is marked with a check straight away; the counts move when
    the site answers. Click another bar to change your vote, or your own bar to remove it. There is no ballot and no
    **Cast** button on these polls.
  - *Every other poll* (multiple-choice, or a vote that is final): click or tap a bar to turn the card to its voting
    side with that choice selected; pick more on a multiple-choice poll, or another, and press **Cast this vote**
    (**Cast these votes** once two or more are ticked). The button that turns the card back without voting sits at the
    right, and **Cast** is offered only once the selection differs from the vote you hold. On a multiple-choice poll
    you may vote in, every bar starts with a small box, ticked on the choices you voted for, and the ballot's markers
    are square; a single-choice ballot's are round. On a poll whose vote may change, un-set every choice and the button
    reads **Remove this vote** (**Remove these votes** for a vote of two or more choices).
  - *After a vote* a message on the card, right under the bar you voted for, says what was recorded, such as `You voted for "Pizza"` or
    `Your vote was removed.`, for six seconds. Where the vote may be changed it offers **Undo**, which puts back what
    you had before (nothing, after a first vote). If the vote is refused, the card goes back to what it showed and
    says why.
  - *Votes never ask you to wait.* When you vote again quickly, here or on another card, the page sends the votes one
    after another as soon as the site allows; leaving the page while one is still on its way asks first.
  - Leaving a changed ballot (turning back, Back to Polls, the page's back arrow, Escape, the browser's back, a link to
    another page such as **Manage Your Polls**, or **Log out**) asks first: discard the change, or cast it. The
    question (such as "Discard your vote?") shows the ballot icon and the poll's title. On a very busy site the card
    may say your vote is *queued*; it has been counted and will be stored within moments.
  - On a phone or tablet without a mouse, a bar you can press is at least 44px high.
- **Your first vote** — until your account has cast its first vote, one card (the first you can vote in on the tab
  shown, or the poll you have open) carries a short hint, "Click a choice to vote" ("Tap" on a touch screen). It goes
  when you vote or close it, and it is not kept in your browser: the site knows whether your account has ever voted.
- **Keep voting** — after a vote, the message offers **Keep voting** when the tab shown has other polls you may still
  vote in; a maximized poll has the same button. It shows those polls as a stack, in the tab's order from the poll
  you were on: the top one is an ordinary card with every choice, and up to three of the polls that follow show the
  first line of their titles behind it, each a step up and to the right. The stack's cards are as wide as the cards of
  the tab's list (a little narrower on a phone, so the ones behind show beside it). Three seconds after a vote the
  card spins away and the next poll takes its place; moving the pointer, touching or typing on the card starts the
  three seconds over, an open panel or the share sheet holds them, and **Undo** stops them. A press on one of the
  titles behind passes the top card over: it flips away (or spins away at once, if you had just voted on it) and that
  poll comes to the top; the polls between them keep their places, and a poll passed over does not come back. The top
  card has **Show Poll Details**, **Share** and **Follow** as any card does; closing the details returns to the stack.
  When the last card has left, the tab's list is back where you left it; the browser's Back, Escape, or a press on
  the tab also leave. With reduced motion asked for, a card fades instead of spinning or flipping. It shows no count
  of polls left and no countdown.
- **What a click on a bar does** — while you may vote, resting the pointer on a bar says **Click to vote**, **Click
  to remove your vote** on your own choice, or **Click to select** on a poll whose vote is cast from its ballot. A bar
  you cannot vote on keeps its name and percentage, shown when the name is cut off.
- **Voting Instructions** — a card in the grid shows a sentence only when you need it before you act: "Log in to
  vote.", the reason you may not vote, "After voting you may not change your vote." on a poll whose vote is final,
  and, to its owner, that a poll is not published yet (that card also opens a panel with every sentence, which its X
  closes). A card has no button for the instructions. A maximized poll shows them in full: in a box on the card (up
  to two lines, with **read more...**) or, on a wide screen, in the first panel on the right, one sentence a line;
  both sides read alike there. They say how to vote (once you have voted, how to change or remove your vote), when
  voting opens or closes, and who may vote.
- **Add your own choice** — on a Private poll whose creator lets voters add choices, both sides of
  the card show an **Add your own choice** button under the bars (at the left, beside More choices) while the poll is open
  and below its maximum number of choices. It opens a panel over the card, its bottom on the last bar: type a choice of up
  to 35 characters under **New Poll Choice** and press **Save** (or Enter): it appears last on the card at once,
  unticked, for every voter, your ticks stay as they were, the panel closes and **Choice added** shows briefly. A choice
  the poll already has (ignoring capitals and spaces) is named under the field as you type, and a refusal (language that
  is not permitted, adding too soon) is shown there with your text kept. **Cancel** or Escape closes the panel; live
  updates never disturb what you are typing. The button shares the More choices row, so it takes no bar's place; on a maximized card it sits above the first bar, at the right, and the panel opens under it. On a Final-Vote poll you can add choices only until
  you have voted.
- **Live Results** — press **Live Results** on any card to watch it update every few seconds
  in the Live Results tab (every 2 seconds, easing off to every 10 while nothing changes; up to
  five polls; a sixth is refused until you remove one). On that tab the same link reads
  **✕ Live Results** and takes the poll off it — for every poll there, even one that has closed
  while you watched it. After 30 minutes without any interaction the tab asks whether to continue.
  Live Results is offered only when `ENV_LIVE_RESULTS` is `1`; it is off by default, and then
  neither the tab nor the cards' control appears, and a link naming the tab opens the usual one.
- **Follow** — the eye on a card (and on the maximized voting side) puts a poll in Following until
  it is archived or has been closed or inactive for six months; press it again to stop. Up to 200
  polls. You can follow a poll you may see (public, or private and invited to or opened by you); a
  poll you lose access to leaves Following and comes back if access returns. Voting never follows a
  poll.
- **Voting Notes** — a poll may have notes under its title, to help you cast your vote: the card shows their first lines, after "(?) Read Me:",
  with **read more...** when there is more. **read more...**, or a tap on the notes, opens the whole notes in a
  **Voting Notes** panel headed "(?) Read Me:", floating over the card as the Voting Instructions' panel does, on the grid and in Poll Details,
  on every device; drag it up or down, and close it with its X (turning the card to its ballot, or maximizing or
  minimizing it, closes it too). Poll Details has no notes panel or tab of its own; the card keeps its notes there.
- **Long polls** — nothing scrolls inside a card. A card in the grid is 400px tall on screens wider than a
  phone, and shows as many choices as it has room for.
  Every results bar, in the grid and maximized, on every screen, is the same height and the same distance
  from the next (`--crowdpoll-bar-height`, 28px, and `--crowdpoll-bar-spacing`, 4px, in `m3-tokens.css`), so a
  card with few choices leaves room under its bars; the voting side keeps its own row sizes.
  When a poll has more, the card shows its leading choices and any choice you voted for, then a row
  such as **Show all 18 choices**, which counts every choice of the poll. The row opens the poll maximized. A bar of a poll whose ballot
  has more than ten rows, or does not fit in the card, opens the poll maximized on its voting side,
  which lists every choice; once you cast, or turn back, the poll goes back to its place in the tab.
- **Show Poll Details** (the Poll Details view) — click a card's title or subtitle, or the
  **Show Poll Details** icon at the right of its title (on either side of the card), to show that poll on its own, in the tab you are on, with
  no scrolling inside the card. On a wide screen both sides list every choice, with no **Show all** row.
  On a phone, a poll of five choices or fewer shows every choice, with no **Show all**
  row. A larger poll also opens with every choice, however it was opened, and **Show fewer choices**
  under them; Show fewer choices keeps, of a poll of twelve choices or fewer, those with votes (all of them
  when none has), and of a longer poll those of its ten leading choices that have more than 2% (all
  ten when none has) and any choice you voted for, with **Show all 37 choices · 30%** under them.
  The voting side always lists every choice. The card works exactly as it does in
  the grid. Close it with the same icon, now a minimize icon, the **Escape** key, or a click on the
  tab you are on; the tab comes back as you
  left it. Your browser's or phone's Back button closes it too, and leaves you on the same page; only a
  poll opened from a link is different, where Back leaves the page as it always did.
  Switching tabs or searching closes it too. While a poll is maximized the address names it beside
  the tab (`/?tab=trending&PID=…`, with the search words on Search), so the address can be copied
  and shared; closing it takes the poll out of the address again. A poll that leaves Trending or
  Newest while you have it open stays open until you close it, and its card then stays first in the
  list until the tab next gets a new list from the server (a **Refresh**, a new search).
- **Share** — the share icon beside the eye, on either side of a card of a poll that is waiting to
  open, open or closed, offers the poll's link (`/?PID=…`) through your phone's or browser's share
  sheet, or copies it and says **Link copied** where there is none. Whoever opens a link sees the
  poll maximized: a guest on a public poll goes to its own page; anyone else lands on the tab the
  address named when that tab fits them (Search only with search words; Trending, Newest and Home
  only for a published public poll; Shared With You only for a private poll someone else created),
  and otherwise on Your Polls, Shared With You, Your Votes, Following or Home, the first that holds the
  poll for them. The tab rides through logging in. Opening a link never follows the poll; the poll
  shows first in the tab after you close it, even when the tab's list holds it further down, until
  the tab's next list from the server.
- **Who voted** — on a private poll whose **Users can see who voted for what** switch is on, the
  maximized view shows who voted for what, below the Voting Instructions and above the line graph, to everyone who
  may see the poll's results (and to administrators). It lists current votes only, by name (never an
  address), each with its **Vote Cast Date**; hover over a date for the time. **Sort by Voter** (the default) groups
  each voter's choices; **Sort by Choice** groups each choice's voters, in the order of the bars, and
  leaves out choices nobody picked. The sort lasts while the poll stays open. The panel grows to fit
  the list and follows the bars: when the counts change it is fetched again, so a new vote appears a
  moment after the bars move. A poll nobody has voted on shows **No votes yet.** On a phone it is a list
  instead of a table: each voter (or choice) is a subheader, with the vote's date (or the number of voters) at its
  end, and its choices (or voters, each dated) under it.
- **Vote history graph** — beside a maximized poll, a line graph shows how each choice's share of
  the vote has moved over time, in the same colours as its bars (a colour too faint for the light or
  dark theme is drawn in a deeper or brighter shade of itself, so every line stays visible), with a
  legend giving each line's current share, highest first and read down its columns (as many columns as fit the width), and the total count of votes (of voters, on a
  multiple-choice poll, where the votes cast can outnumber them). A poll with more than 10 lines shows
  the leading ones, those that together hold 80% of the shares and never more than 10; **Show all** draws the rest. Tap a choice in the legend to pick out its line
  (the others are dimmed); tap it again to go back. A line under the legend says so: *Click any label to highlight that choice*. Choose **1 Day**, **1 Week**,
  **1 Month** or **1 Year** (only the ranges the poll's history covers are offered; the longest is
  shown first). The scale ends at 25, 50, 75 or 100%, whichever fits the lines shown, so small
  shares fill the graph. Point at the graph, or touch it on a phone, to read every line's share at that
  moment: the legend shows the time and the shares, and nothing covers the graph. A reading you
  touched or clicked stays, also while you use the legend, until you tap outside the graph.
  From the keyboard, Tab to the graph and use the Left and Right arrow keys (Home and End for the
  ends, Escape to hide the reading); a screen reader reads each point. Times are in your own time
  zone. The graph updates itself about once a minute while it is open. Anyone who may see a
  poll's results may see its graph, guests included on public polls. Choices with less than 1% of
  the current vote are left off. The graph is drawn on every poll; the wizard has no setting for it.
- **Result colours** — each result bar has a vivid colour of its own, on a pale tint of the same
  colour. Each poll takes its own run of colours from the palette, starting at a point set by the
  poll itself, so neighbouring cards look different, and a poll shows the same colours wherever
  it appears. The label and percentage are dark over the tint and turn light (or stay dark on the
  paler colours) where the bar is filled. Yes and No answers are green and red, and are drawn exactly
  like any other colour. On a dark screen each bar looks exactly as it does on a light one,
  with its text still easy to read.
- **Result percentages** — on a single-choice poll a bar shows the share of voters who chose it. On a
  multiple-choice poll it shows the share of all the selections made, so the bars add up to 100%.
- **Look and dark mode** — the site follows Google's Material 3 design, in the Oswald typeface (notes in Source Serif 4):
  tabs, buttons, menus, dialogs and short messages ("snackbars") look and respond the same way
  everywhere. The site is light for everyone, whatever your device's own light or dark setting.
- **Site Settings** — the avatar menu's Site Settings item (a gear, for every logged-in user) opens a
  page with one setting, Color Scheme: Light (the default) or Dark. A choice applies at once, with no
  Save button, and is saved to your account, so every page, the administration pages and the line
  graph included, opens in it on any device you log in on. Other open tabs switch too. If the save
  fails, the page goes back to the scheme your account holds and says so. Signing out returns the
  browser to Light. Poll Administration's menu item now has its own checklist icon.
- **Tooltips** — resting the pointer on an icon, or reaching it with the keyboard, explains what it
  does. On a touch screen, press and hold the icon. A result or choice whose name is cut off shows
  the full name the same way.
- **Fixed header** — the header, and the tab row beneath it on the home page, stay in place while
  you scroll; the page's content moves underneath them, never over or under.
- **On a phone** — the site is laid out 480 px wide and scaled to fit your screen, so it looks the same on
  every phone, only a little larger or smaller, and you can pinch to zoom as usual. A small tablet, a folding
  phone and a small phone turned sideways get the same layout 640 px wide, scaled the same way. A larger
  phone turned sideways, and a tablet, use the screen’s own width. Text is larger than on a wide screen, and
  every button, link and row is large enough to tap with a thumb.
- **Poll cards on a phone** — each card is short, one to a row, and nothing scrolls inside it. A poll with
  six choices or fewer shows them all. A longer poll shows its six leading choices, then any choice you
  voted for, then a row such as **Show all 18 choices**, which counts every choice of the poll. The title takes up
  to three lines, and the subtitle and the notes one line each. Tap the title or the **Show all** row to open
  the poll maximized; the notes line opens the Voting Notes panel.
- **A bar votes, or opens the ballot** — where a vote can be cast, clicking or tapping a bar (or Enter or Space on
  it) casts your vote on a single-choice poll whose vote may be changed, and on every other poll opens the voting side
  on that choice, even after you have voted (a different choice is then a changed vote; on a multiple-choice poll it is
  added to your votes), also on a card with a **Show all** row. The **Show all** row itself never votes: it opens the
  poll maximized on its results. A guest is sent to log in. Where no vote can be cast, such as on a closed poll, a bar
  opens the poll maximized in the phone layout and does nothing at wider widths.
- **Voting on a phone** — the voting side always lists every choice. On a card that shows all its choices,
  a bar turns the card over where it is. On a longer poll, a bar opens the poll maximized on its
  voting side: the full ballot scrolls with the page, and **Back**, the number of choices you have
  selected and **Cast this vote** stay fixed at the bottom of the screen, above the cookie notice.
- **Long ballots** — on a wide screen, a maximized voting side with ten or more choices repeats
  **Cast** and the turn-back button under the title and its Voting Instruction, unless the window is
  tall enough to show the bottom **Cast** row when the ballot opens.
- **A maximized poll on a phone** — the poll fills the column and shows its choices by the same rule as
  on a wide screen (see **Show Poll Details** above). Above the card, on the back arrow's row just under the Tab Bar
  (with the Search box between them on Search), are the poll's **Share** and **Follow** buttons (on a wider screen the back arrow, and the Search box on Search, sit 4px under the
  Tab Bar, the card 12px under them); the card's header keeps its title and Back to Polls and, under them, the
  **Poll Tab Menu**: **Poll Results**, **Vote**, **Voting Trend** (the vote history graph),
  and **Who Voted**, each an icon beside its name. Poll Results and Vote
  are the card's two sides: Vote turns the card to its ballot, and Poll Results (or another tab) turns it
  back, asking first if you have unsaved choices; the menu follows the card when a bar, **Cast** or the
  ballot's back arrow turns it. The other tabs show in the card's body, under its header, in place of the bars. The view opens on Vote
  when you tapped a bar, and on Poll Results otherwise; a tab you can't use
  (Vote when you may not vote, a section the poll lacks) is greyed out, and a poll whose bars cast the vote has no
  Vote tab. The list of voters
  and the graph are loaded when you first show their tab. Your phone's Back button closes a
  poll you opened from a card and returns you to the list where you left it.
- **The tab bar on a phone** — on screens up to 900 px wide the home page's tabs are each
  a small icon beside the name, a name of more than one word wrapped word by word to shorten the row, with no scroll arrows: where more tabs wait beyond an edge the row
  fades out there, and a swipe scrolls it with your phone's own momentum. Tapping a tab that is half
  hidden, picking one from the All tabs menu or moving to one with the arrow keys slides it fully into
  view (at once if your device asks for reduced motion). With a mouse, drag the row or turn the wheel
  over it to move it sideways. Refresh sits under the bar at the left and the All tabs menu at the right, each
  flush with the edge of the poll cards below.
- **Back to top** — once you have scrolled a good way down any page, a button appears at the
  bottom left; press it (or reach it with the keyboard) to return to the top at once.
- Guests can browse Trending and Newest, search, and open any poll maximized; everything else
  asks you to log in.
- **Privacy Policy and Terms of Service** — every page ends with a footer linking the Privacy Policy
  (`/privacy`), its Cookie Use section and the Terms of Service (`/terms`), with
  `privacy@crowdpoll.vote` for privacy questions and `support@crowdpoll.vote` for everything else.
  When you are logged in, it also has a **Delete Account** link, which opens the delete dialog.
  Creating an account needs the "I agree to the Terms of Service" box ticked; when the Terms change,
  you are asked to accept them again on your next visit before you can do anything else.
  Opened from another CrowdPoll page in the same tab, the Privacy Policy and the Terms show a **Back**
  arrow under the header, in line with the logo (on a phone, above the title); it returns to that page, past any
  section links you followed. Opened in a new tab or from another site, they show no arrow. The home page keeps
  the tab you are on in its address (`/?tab=your-votes`, for example), so a return by the Back arrow, the
  browser's Back button, a reload or a bookmark shows that tab again; a tab you may not use while logged out
  shows Trending instead. The Delete Account dialog's **Cancel** (or Escape) takes you back to the page you came
  from the same way, and so does the Poll Administration page's Back arrow; opened directly, Cancel closes the
  dialog in place and the admin arrow opens the home page.
- **Device evidence** — when collection is on, CrowdPoll records a fingerprint of your device and browser each
  time you log in and vote, to help uphold one account per person. Nothing you see changes, and a fingerprint
  never stops you voting. It is kept about 4 months at most and goes with your account; the Privacy Policy's
  [Device Evidence](/privacy#device-evidence) section says exactly what is kept.
- **Your data** — the Privacy Policy explains how to get a copy of your data, and its **Delete your
  account** link opens the Profile page's delete dialog: type DELETE to confirm. Your account, sessions, bookmarks and the
  polls you created go at once; your votes on other people's polls stay counted, shown as
  "Deleted user"; a ban from a poll stays.

## For administrators

- **Poll cards** — the admin page (`/admin`) lists each poll as a row (see *Poll rows* below); opening a row
  shows the poll's card: its state and actions,
  a panel with Open, Close and Archive, who created it (`Created By: <username> (<email>)`) and the dates it was created and launched, a panel of
  counts, and the poll's five **settings rows** — Who, Title, Choices, How and When — each showing what is set
  ("Everyone on CrowdPoll", the title, the choices, "Shown in the order entered", when voting starts and ends) and a
  status tag. A row with something you may change is a button that opens the editor at that row; the others are plain
  text. An *Anyone you send the link to* poll shows a small **Copy poll link** button at the end of its Who row, the one place in
  the card's body to copy the link; Step 1 of the editor has none, so a copied link always previews the poll as it was
  last saved.
- **Search** — the Search view's filters sit in a panel the same width and look as a poll card, in the
  same centred column as the view tabs. Free text, state, created by, the date groups and the count groups
  are fields; visibility, choice mode and vote mutability are each one row of three radios (Any, then the
  two choices). Under them, two checkboxes narrow the list when ticked and do nothing when not:
  **Line graph enabled** keeps the polls whose line graph is on, and **Custom colors set** the polls with at
  least one choice whose color was picked by hand. **Clear** empties every field, unticks both checkboxes and
  puts each radio row back on Any. The form is compact and looks the same on every screen. **Collapse search**, a
  yellow bar on top of the panel, folds it away (the button then reads **Expand search**); it folds itself after a search that shows results
  and stays open when nothing matched. Clicking the **Search** view tab opens a collapsed panel. On `/admin` the view tab
  is **Poll Query** and the panel's buttons read **Run query**, **Reset query fields** and **Collapse query form** /
  **Expand query form**.
- **Poll rows** — every admin view, and the list a poll creator sees, shows one compact row per poll in one frame
  that looks like a card (up to 840 px wide), with every second row shaded. A row has two lines: the title and
  subtitle, then the state with no label ("OPEN"), who may vote, the same on `/manage` and `/admin`: *Everyone on CrowdPoll*, *Invitation only* or *Shared link*, "Created by:
  <user name, else email> on <date>" (on `/manage`, which lists only your own polls, "Created on <date>") and the number of voters. In the Search view a line above the list says how
  many polls matched ("12 polls match."). Click a row, or press Enter or Space on it, to open that poll's card under
  it; click it again to close it. One card is open at a time, and a list with a single poll opens it for you. The
  list keeps itself current without opening, closing or moving anything. While you edit a poll, the rows, the view
  tabs, **Search** and **Clear** are held ("Finish the open Poll Set Up first") until you close the step. The
  edited poll's own row saves the step that is open and closes the card.
- **On a phone** — on `/manage` and `/admin`, a tapped row's card opens over the page, just under the site header,
  which stays visible and usable; the rest of the page is dimmed and does not scroll. The card keeps its usual width,
  is as tall as its content, grows when a step needs more room (never shrinking while it is open) and scrolls inside
  itself past the bottom of the screen. It closes on its **X**, **Close**, a confirmed delete, **Duplicate This Poll** (the copy's row is then brought into
  view), archiving or hiding it from its menu, a tap on the dimmed page, **Escape** or the phone's Back. With a
  step open, each of these saves it first. **Go Live**, the state buttons (**Start voting**, **End voting**, **Hide
  poll**) and **Re-attempt screening** leave the card open with its new state; after Go Live the focus is on the Go
  Live row and the server's message is on the card. **Create new poll** and a `?PID=` link
  open the card the same way, and a list of one poll does not open its card by itself. Turning the phone or widening
  the window past 640 px moves an open card to its row, and back, with your changes kept.
- **View Poll** — a round button at the left of a row opens the poll itself (`/?PID=…`), as a voter sees it. It
  shows only on a poll you can open from its link, so never on a poll that has not been published.
- **Create new poll** — the **CreatePoll** brandmark (its glyph and wordmark) starts a new poll from three places:
  the Tab Bar, at every width, where it stays at the right, just before the ⋮ button, while the tabs scroll beside it
  (the right scroll arrow is to its left), and the ⋮ menu, directly after Home, wherever that menu is
  shown; the main menu, on every page; and the **Create new poll** button on `/manage` and `/admin`. No page's header
  carries a Create Poll link. Each opens your page with a new poll already started; closing its card takes the page to the top, where the new poll is the first row. A guest who chooses it logs in
  first and then lands there; a member who may not create polls sees the menu item greyed, with "Needs permission to
  create polls".
- **The checklist** — a new poll's card is a list of five rows: **Who**, **Title**, **Choices**, **How** and
  **When**. Each row of a poll being set up starts with an icon for its status (a green ringed tick for Done, a red box for a
  step still to do, crossed for a Problem). Each row shows what is set and, unless it is Done, a tag with its status: **Needs input** (nothing usable yet: a new poll's Title,
  Choices and How, because you must choose how many choices a voter may select), **Default** (a value you have not looked at: Who and When start this way, and the tag goes once you open the step) or **Fix** (a Problem: the row then says what to fix, in red, in place of its value). A row is Done, with its tick and no tag, once you left the step with the step button or **OK** and it is valid. One row is open at a time; the
  Who, Title and Choices steps have their question as a heading ("Who can vote?", "What is your poll called?", "What
  are the choices?"), and How and When start with their first setting. While a row is open, each closed row shows
  the first line of its value only. The card has no title above the rows: the Title row shows it. **OK**
  saves without a message. On a first set-up any row opens when you select it, so the steps can be done in any order; the rows'
  icons show which are left, and Go Live waits for all five.
- **One forward button** — the card looks the same whether or not a step is open: pressing a row opens its step in place. At the foot of the open step are **Previous** at the left and the step button at the right, then, on a line of their own, **Cancel** and **OK**, which both close the step. The one prominent
  button reads **Next Step: Title**, **Next Step: Choices**, **Next Step: How**, **Next Step: When** (its tooltip says the same); the last step has none, and its
  **OK** finishes the set-up. Each press saves the poll, marks the step as passed and opens the next row. If the save fails the
  row stays open with your answers and a line above **OK** says the step was not saved. The list's last row leads
  to the first row that is not Done, and reads **Go Live** only when all five are Done; Go Live
  sends the poll to be reviewed. **Previous** goes back a row and is not shown on the first step (it and the Next Step button are drawn as arrows, pointing left and right; from the keyboard, **Tab** goes from a step's fields straight to its Next Step button, **Enter** on an option moves on, and **Ctrl+Enter** in the Choices box goes to the next step; the Choices box opens for typing when the focus reaches it and closes, keeping the text, when the focus leaves it), **OK** saves the step, marks it as passed and closes it, and **Cancel** takes back what you changed on it,
  asking first. Selecting another row saves the open step and opens that one; **Close** and the **X** save it and close the
  card; neither marks the step as passed. A new poll whose card or page is closed before any step was saved is discarded: it leaves no row in the list. New polls
  are public (a creator's start as *Anyone you send the link to*) and let voters change their vote unless you choose
  otherwise.
- **Go Live, the last row** — under the five steps the list ends with a **Go Live** row, which is not a step and has no
  page. While a step is not Done it shows the crossed box and "Complete all the steps above", and pressing it opens the
  first row that is not Done. Once every row is Done it shows an empty green ring, 'Final step: Click "Go Live"' and
  the Go Live mark, and the whole row goes live. On a poll that has gone live it shows the tick and "Your poll is
  live." There is no **Continue set-up** button. A poll that was being set up
  before the checklist existed opens with no row Done, so each step is confirmed once.
- **Plain wording** — the subtitle and the notes say they
  are optional in the help text under their label, and the Link Preview Message and the Custom Email Message are marked "Optional"; and the settings few polls change sit
  under **More advanced settings**: in Who, the two messages; in Title, the Voting Notes
  and (for an administrator, on a public poll) the Keywords, each with its label beside its box; in Choices, the display order
  and Voters may add choices; in View, the colors. More advanced settings opens by itself when a setting inside it is not at its
  default, and the row shows those settings either way.
- **Yes / No settings** — the wizard has no switches: each on/off setting (Users can see who voted for what,
  Select colors for the poll choices, Voters may add choices, What order are the Choices displayed on the Poll
  Card
  choices) is its name over two radio buttons, **Yes: …** and **No: …**, each saying what that answer does, so
  both answers are in view. "On" below means Yes, "off" No.
- **Who can vote** — Step 1's three answers are each in their own outlined box. With *Only people you invite* chosen,
  an **Invitees** row is added under the Go Live row, where you invite people (see *Inviting people*).
  Users can see who voted for what stands under the chosen answer, above **More advanced settings**, for the private answers (Anyone you send the link to, or
  Only people you invite) and not for Everyone on CrowdPoll.
- **Leaving while editing** — refreshing the page, closing the tab, Back or typing another address while the
  wizard is open frees the poll at once (after the usual "Leave site?" question when answers are unsaved), so the
  reloaded page can edit it again straight away; the answers not saved are lost.
- **Help icons** — each option and Yes / No setting of the wizard, the Notes field and the When to vote questions carry a
  green **?** (tooltip "Help") beside their label, also under More advanced settings; it opens a dialog explaining the setting (one **Close** button, Escape or a click
  outside closes it). Pressing it never changes the setting. The Who can vote, Choices, How to vote and When to vote
  steps each have one dialog: any of their icons opens it, with every entry of the step under its own heading. On the
  Choices step the icons follow each radio's label (Results order, Order entered above, Yes, No), not the settings' names.
- **Choices** — the Choices step shows every choice, separated by commas and on as many lines as they need, between a line above and the
  underline (*Enter your choices here*, in italics, when there are none); clicking anywhere in the box opens the full
  list, one choice per line, with **Done** under it. **Done**, the step button, **OK** or **Go Live** keeps what
  you typed. Choices pasted into the list (Ctrl+V or a long press) drop repeats; there is no help text under the field
  and no **Paste choices** button.
- **What order are the Choices displayed on the Poll Card** — under More advanced settings on the Choices step, two radios: **Results order** (first, the default), voters
  see the choices from most votes to least; **Order entered above**, in the order you entered them, on the results and the ballot
  alike. Its help dialog explains both, with example lists in boxes: two in results order, and three natural orders (2020 to 2026, 5 Stars to 1 Star, income ranges). It can be changed at any time, even after votes, and the Choices row then says "Shown in the
  order entered".
- **Notes** — Title & Tags has a **Notes** field after Subtitle: up to 6000 characters of text with
  **bold**, *italic* and underline (the toolbar, or Ctrl/⌘+B, I, U) and line breaks; pasted text
  keeps no formatting. **... edit ⌄** opens the editor in place; **Done** (at its foot, beside the character count) keeps the notes in the
  wizard, **Cancel** or **Escape** drops the change (asking first), and the step button
  keeps it. The notes are saved with the step button, **OK** or **Go Live**, are screened with the
  title, subtitle and choices, and on a poll with votes wait for review like a changed subtitle.
  The read-only card shows their first two lines. Duplicates carry them.
- **Colors** — on the Choices step, first under More advanced settings, an administrator (on `/admin`) can turn on **Select
  colors for the poll choices** (off: colors are automatically assigned); a regular user's Choices step (`/manage`)
  has no such setting, and colors a poll already has are kept and then choose a color for one or more
  choices from a fixed palette of eighteen, shown as a grid of named swatches. Turning the switch off
  saves every choice on Automatic; saving it on with no color picked saves it off, and it opens on
  for a poll that has a color. A choice left
  on **Automatic** is colored as before, and choosing a color for one choice never changes the
  color of another that was left on Automatic. Colors can also be changed after voting has
  started, while the choices themselves stay locked; changing only colors does not send the poll
  to be reviewed again. With the switch on, the Choices row says how many colors have
  been set manually; with it off, it says nothing about colors.
- **Voters may add choices** — on a Private poll, More advanced settings on the Choices step holds a **Voters may add
  choices** Yes / No setting, No by default, which can be changed at any time, even after votes; the Choices row
  says so when it is on, and nothing when it is off. A choice a voter adds is an ordinary choice: you can
  rename, recolor or delete it. On a poll that shows who voted for what, the Choices step lists
  **Added by** with the voter's name for each choice a voter added; nothing is recorded on an
  anonymous poll, and the name goes when that account is deleted. Saving the wizard keeps any
  choice a voter added while it was open; only the choices you removed are deleted. A duplicate keeps
  the switch as it was, and its choices, but not who added them.
- **Editing a poll** — select the settings row you want to change and the editor opens at that row. A poll that has
  gone live opens with all five rows Done, each with its tick, and every row reachable; its open step has the same **Previous**, **Next**,
  **Cancel** and **OK**. Moving between the rows sends nothing: your changes are kept in the card until **OK**, **Close** or the **X** sends
  them all, since one save can send the poll to be reviewed. **OK** says why while a setting is invalid, and **Cancel** takes back every change not yet sent.
  Only what the poll's state allows can change: everything until the poll has
  votes. Once it has votes, the title, subtitle, notes, choices, dates and bar colors stay editable,
  a private poll can switch between *Anyone you send the link to* and *Only people you
  invite* (both ways), a single-choice poll can become
  multiple-choice (never back), and whether voters may change their vote switches both ways.
  Visibility (public/private), anonymity and keywords stay frozen. Editing never interrupts an
  open poll: voters keep voting while the editor is open. **OK** applies everything
  except a changed title, subtitle, notes or choice list at once; those four wait as *changes pending
  review* — the poll stays open and unchanged until the review approves them — and the card says
  so until it resolves (or shows *changes rejected* with the reason). Choices change by label:
  a kept line keeps its votes, a new line is added, and a removed line's votes are released —
  the card asks before you delete a choice that has votes, and those voters may vote again.
  Changing only colors on a poll that has votes is applied without review.
- **Keywords** — a public poll can carry search keywords (lower-case letters, digits and spaces, 200 characters in
  all); home search finds the poll by them. They are edited like the choices: the box shows them with commas between,
  and a click opens a plain list with one keyword on each line and a **Done** button. Only administrators add them, on `/admin`: `/manage` has no Keywords
  field, and a creator's edits keep a poll's keywords.
- A poll's voter count limit and banned voter list keep their stored values, but cannot be
  changed on the admin page for now; the invitation list is managed from the Invitees panel.

## For poll creators

Every account has three grants: **View Polls**, **Vote on Polls** and **Create Poll**. New and
existing accounts hold all three. Administrators (`ENV_ADMINS`) hold every grant on every poll,
whatever is stored for their account.

- **Create Poll** — with both Create Poll and View Polls, the **CreatePoll** brandmark (in the Tab Bar and the main menu) and the
  profile menu's **Manage Your Polls** entry open your own Manage Your Polls page, `/manage` (an administrator's entry reads **Poll Administration** and opens `/admin`, and each is sent to their own page from the other). There you see only the polls you created, with no views and no search form,
  and a poll's card shows neither Created By nor Banned Voter Count;
  and you can create, edit, publish, open, close, archive, duplicate and delete those polls.
  An unpublished poll's card ends its list of steps with the **Go Live** row, on `/manage` and `/admin` alike; the actions read **Duplicate This Poll** and **Delete This Poll**.
  Deleting (the **Delete poll** button beside **Hide poll**; there is no trash icon and no ⋮ item for it) is always offered; on a poll that cannot be deleted yet it opens a
  dialog, with only **OK**, saying why and what to do first (e.g. "End voting" and then "Hide poll").
  On `/manage` and `/admin` the states and the messages about them are in words a voter would use:
  *Poll Set Up incomplete* (INITIALIZED), *Finishing Set Up* (EDITING; on a card, *Finishing the Set Up in another window*), *Being approved* (AWAITING APPROVAL), *Rejected*,
  *Waiting for voting to start*, *Voting has started*, *Voting has ended* and *Hidden* (ARCHIVED), in the cards
  and the search dialog's *Poll State* field; a row of the list shows its state as a mark at the end of the title's line
  (*Finishing Set Up*, *Editing*, *Awaiting Approval*, *Rejected*, *Voting Not Started*, *Voting Started*, *Voting Ended*, *Hidden*),
  and **Live** at its start once the poll has gone live, with the View Poll icon under it if you can open the poll; voting starts and ends rather than opens and closes, everywhere
  (*Voting starts …, and ends …*, *Voting ended …* on a closed poll's card). The state buttons read **Start voting**,
  **End voting** and **Hide poll**,
  and the card's Launched date reads *Go Live date* (*not Live* before it), on `/manage` and `/admin` alike.
  A new poll starts with no title (its Title field says *enter your new poll title*) and is published only once it has one.
  Your new poll starts as *Anyone you send the link to* (an administrator's starts public).
  Re-attempting a rejected poll's review stays with administrators; edit and
  publish the poll again instead. Any other poll answers "not found". On the cards of your own polls a pencil sits
  before Share, and the footer's "Your poll" is a link after the same pencil: either opens the admin page on that
  poll, editing it (or saying why it cannot be edited now).
- **Vote on Polls** — without it, every poll card's Voting Instructions begin "You do not have permission to vote." and
  offers no vote.
- **View Polls** — without it, no tab shows any poll card, only "You do not have permission to view
  polls."; searching and adding a poll to Following or Live Results are refused, though removing one
  still works. Nothing already followed is deleted. Signed out, public polls show as
  for any guest.

**Inviting people.** On an *Only people you invite* poll, the list ends with an **Invitees** row, under
the Go Live row, while setting the poll up and after it is live. Until somebody is invited it reads "Enter email addresses" and
"Needs input", with 'You may do this after "Go Live".' before Go Live and "You may come back later to do this." after it, when
the live poll's hint reads "Final step: add email addresses to Invite participants."; after that it has a tick and one line per status that anybody holds ("3 Waiting", "2 Sent", "1 Voted").
Select the row to open the **Invitees** panel in it, and select it again to close it; on the card of a poll that is not being edited it
opens in place. Enter the email addresses, one per line (commas and
spaces separate them too), and choose **Invite**; any address that could not be added stays in the field with the reason.
Each person gets one email from CrowdPoll inviting them in your name, sent when voting starts — a line under the box
says so, with the date for a poll that starts later — and people added before then wait. The **Go Live** row then reads
'Final step: Click "Go Live"', and it goes live at once, with or without anybody invited. The open Invitees row ends
with **Cancel** and **OK**, as a step does; both close it. On a live poll switched to *Only people you invite*, save that change first, then invite.

Each row shows one of seven statuses:

| Status | Meaning |
|---|---|
| *Waiting* | not emailed yet: voting has not started, or today's allowance is used up |
| *Sent* | the email was handed to the mail service |
| *Delivered* | the person's mail server accepted it |
| *Seen* | the email was opened (not every mail program reports this, so the count is "at least") |
| *Opened* | the person opened the poll |
| *Voted* | the person voted |
| *Couldn't deliver* | with the reason: "The email bounced.", "Marked as spam.", "Could not be sent." or "This address has asked not to receive invitations." |

Above the list, a line of counts shows how many invitees hold each status, and while any are Waiting a line says when
they will be sent. People who could not be reached are listed first. Their menu offers **Fix address**: type the
corrected address and the invitation starts over on the same row, without using another place on the list; a refused
address shows the reason and leaves the row as it was. A row's menu can also **Resend invitation** once, `ENV_INVITATION_RESEND_WAIT` (a day by default) or more after the last
email, while the poll is open, or **Remove** the person (and, after a confirmation, their vote). An address whose owner
marked an invitation as spam is not sent another invitation, by you or by anyone else. In the list of polls, an
invitation poll's row shows its counts ("12 invited · 3 voted · 1 couldn't deliver"). Delivered and Seen need delivery
reports to be set up for the site (see *Email*); without them an invitation stays Sent until the person opens the poll.
You can invite and remove at any
time until the poll closes, without pausing voting. You may send at most `ENV_MAX_INVITATIONS_PER_DAY` invitation emails a
day across all your polls; the rest go out as the day's allowance frees up. Dates in the email are in your time zone. Someone
who logs in with a differently written form of the invited address (a Gmail address with or without dots, or a `+tag`)
is matched to their invitation.

**Custom Email Message.** While Step 1 is set to *Only people you invite*, the wizard shows a **Custom Email Message**
field, marked Optional, under More advanced settings. It works like the Notes field — "... edit" opens the same
editor, with line breaks, bold, italic and underline — and holds up to 1000 characters, formatting marks included. The
message appears in a shaded box under the "… invited you to vote …" paragraph of every invitation and reminder, as it
stands when each email is sent, and the Who row says *A Custom Invitation Email Message has been entered*. It is reviewed with the title, subtitle and notes: on a poll that already has votes a change
waits for approval, and emails carry the approved message until then. Switching the poll to another *Who can vote*
answer hides the field and stops sending the message but keeps it, so switching back restores it. Only you and
administrators see it; voters never do, and Duplicate copies it.

The invitation's **Open the poll** button can also sign the invitee in, once, without a second email: it opens a
confirmation card naming the invited address, where one press of **Continue** signs them in and lands them on the poll,
maximized — a new address just ticks the Terms of Service box first, and a browser logged in as someone else offers
**Log out and continue** in one press. Each email's link works until the poll ends or for 30 days, whichever comes
first, and only the newest email's link logs in, once; any link that no longer logs in still leads to the poll's
ordinary login flow, so old invitation emails never dead-end. Opening the link writes nothing by itself, which keeps
corporate mail scanners from using it up.

There is no page for changing grants yet. To change one, edit the `permissions` column of the
`user` table (any of `View Polls`, `Vote on Polls`, `Create Poll`). The change takes effect when
the user next logs in, or once their cached session expires (`ENV_SESSION_CACHE_TTL`).

## Prerequisites

| Environment | Needs |
|---|---|
| Tests (`npm test`) | Node.js 22 only — an embedded PostgreSQL is downloaded with the packages |
| Development (`npm run dev`) | Node.js 22, PostgreSQL 16 (Windows installer or Docker), an Amazon SES development sending key for the login-link emails (a send-only IAM user; development mail is real mail) |
| Production | DigitalOcean App Platform with Managed PostgreSQL, Managed Valkey, Managed OpenSearch and a Spaces bucket with its CDN (the last three are optional: without them the app uses an in-process cache/queue, PostgreSQL full-text search and serves the TRENDING and Newest objects and assets itself — fine for one instance, not for a fleet) |

### Windows 11 development machine

```powershell
winget install OpenJS.NodeJS.LTS               # Node 22
winget install PostgreSQL.PostgreSQL.16        # PostgreSQL 16; create a database named app01
```

Create the `app01` database (for example with pgAdmin or `createdb app01`); the server creates
every table on start-up.

Where Windows Smart App Control is on, the installed server cannot run: its `postgres.exe` is not
code-signed and is blocked, so connections are reset and the service does not start. Run PostgreSQL
in Docker Desktop instead, with the password of your `ENV_DATABASE_URL`:

```powershell
docker run -d --name crowdpoll-pg --restart unless-stopped `
  -e POSTGRES_PASSWORD=<password> -e POSTGRES_DB=app01 `
  -p 127.0.0.1:5432:5432 -v crowdpoll-pgdata:/var/lib/postgresql/data postgres:16
```

`devScripts/launch-dev.ps1` uses whatever already answers on the database port, and starts the
Windows service only when nothing does.

## First-time setup

```powershell
git clone https://github.com/roadraceresults/nativeAuthOAuth ; cd nativeAuthOAuth
npm install

# Create the git-ignored launch assets (.vscode/launch.json, devScripts/launch-dev.ps1)
# from the checked-in templates. This also generates one random ENV_BETTER_AUTH_SECRET
# (48 chars) shared by both files — the server refuses to start without a valid secret.
./devScripts.example/setup-dev.ps1        # add -Force to regenerate (mints a new secret)

# Then put your SES development sending key (ENV_SES_ACCESS_KEY_ID / ENV_SES_SECRET_ACCESS_KEY)
# and your PostgreSQL connection string (ENV_DATABASE_URL) into BOTH git-ignored copies.
```

## Running

```
npm run dev          # tsx watch src/server.ts — or ./devScripts/launch-dev.ps1, which sets the ENV_* variables
./devScripts/launch-dev.ps1 -Built   # the same settings, but builds and serves the built files, as a release does
npm run build        # compiles to dist/, transforms the site's own scripts, style sheets and pages (hard to read, not secret), and writes fingerprinted copies of the static assets
npm run test:built   # builds, then runs the browser-side tests against the built files (by hand, before a release)
npm start            # node dist/server.js
npm run reconcile    # recomputes every poll's vote counters from the stored votes
psql "<the development ENV_DATABASE_URL>" -f devScripts/forget-votes.sql   # removes every vote of the address written in the file, to test again as an account that has never voted; the file says how to clear the cache afterwards
npm run publish-assets   # uploads the fingerprinted assets to the Spaces bucket (after build; needs ENV_SPACES_*)
npm run fcaptcha     # runs the FCaptcha server locally on port 3001, for the human check (see The FCaptcha service)
npm run deploy       # starts a production deployment of main and follows it (needs DIGITALOCEAN_TOKEN)
npm run file-manifest -- <project>   # writes a file manifest of a git project (see File manifest below)
npm run voting-instructions   # writes devScripts/VOTING-INSTRUCTIONS.md: every Voting Instruction a poll card can show, numbered and titled by poll state, viewer, face and place, bold and italics as on the card
npm run remove-tracking-comments   # removes comments that cite tweaks, requirements, tasks or spec paths; -- --dry-run previews, -- <path> narrows
npx tsx devScripts/favicon-ico.ts    # regenerates src/public/favicon.ico from favicon.svg (see Site icon below)
```

The server starts by running its database migrations (it refuses to start if one fails),
connects to the cache, chooses the search engine, mounts the routes, and starts the
background sweeps and the vote writer. Open <http://localhost:8080>. Administrators are the
addresses in `ENV_ADMINS`; the admin page is at `/admin`, and the regular users' copy of it (a poll creator who is not
an administrator) at `/manage`, with its own `manage*.js` and `manage*.css` files.

## Testing

```
npm test             # every suite, on an embedded PostgreSQL with the in-process cache — no services to install
```

Where Windows Smart App Control blocks the embedded PostgreSQL binaries (`spawn UNKNOWN` at start-up), set
`TEST_PG_ADMIN_URL` to a local server's connection string for a role that may create databases, such as
`postgres://postgres:<password>@localhost:5432/postgres`. The run then creates and drops its databases there; only a
localhost server is accepted.

Set `ENV_VALKEY_URL` (for example `redis://localhost:6379`) to also run the cache integration
suite against a real Valkey or Redis server. Load tests for a deployed fleet live in
`devScripts/load/` (k6) with their own README; `devScripts/populate/seed-polls.ts` seeds a
database with 250,000 polls and a realistic vote distribution for them.

`npx tsx devScripts/populate/populate-poll.ts <poll-data.json>` creates one public poll from a JSON
file, or refreshes it, and fills it with simulated votes (`test_<n>@crowdpolltest.test`) that replay
the file's time series, moved so the latest data point is today. It writes through the app's own
poll, vote and counter paths, so the poll looks the same as one people voted on. A rerun keeps the
poll's id and replaces only its simulated votes. A file whose `type` contains "line graph" turns the poll's line graph
on. The database must already be migrated; see
`devScripts/populate/README.md` for the file format.

The poll data files come from saved poll pages. Save a page (and, for a Polymarket line graph, its network record as a
`.har` file) in the git-ignored `polldata/` folder, describe it in a small YAML file beside it, and extract it:

```yaml
- graph_title: "What will be the top US Netflix show this week? (October 27)"
- input_html: netflix_show.html
- input_history: netflix_show.har
- output_json: netflix_show.json
```

```
npm run extract-all polldata/netflix_show.yaml       # detects the page kind and writes polldata/netflix_show.json
npm run populate-poll polldata/netflix_show.json      # then creates or refreshes the poll from it
npm run populate-all-polls polldata                   # or every .json file in a folder
```

| Command | Extracts |
|---|---|
| `npm run extract-all <config.yaml>` | any kind below: the `type` key's kind, or the one it detects |
| `npm run extract-cnn <config.yaml>` | a CNN line graph |
| `npm run extract-polymarket <config.yaml>` | a Polymarket line graph, from its `input_history` price record |
| `npm run extract-politico <config.yaml>` | a POLITICO Poll of Polls chart |
| `npm run extract-polymarket-yes-no <config.yaml>` | a Polymarket yes/no page |

The keys are `graph_title` (the chart's title on the page), `input_html` and `output_json`; `input_history` (needed by
`extract-polymarket`; `extract-politico` names it but does not read it) and `url` (needed by `extract-politico`); and,
optionally, `type` (`cnn line graph`, `polymarket line graph`, `politico line graph` or `polymarket yes no`), `title`,
`subtitle` and `notes` (the poll's notes, in the editor's `**bold**`/`*italic*`/`++underline++` marks; a YAML block
`notes: |` keeps line breaks). Paths are relative to the YAML file. Each kind-specific command accepts only its own keys. A command
prints what it read and `Wrote <file>`, or one `Error:` line and exits with 1 without writing; an output that would
overwrite an input is refused. The written file takes its title from `title` (else `graph_title`) and its subtitle
from `subtitle` (else `Poll for Demonstration`) and its `notes` from `notes` (else `""`), with the creator `devadmin01@crowdpoll.vote` and 1,000 votes; `extract-all` and `extract-polymarket-yes-no` also
write the page `type`, its `url` when given, and `oldest_age_in_days: 365`, so `populate-poll` replays only the last
year of data points (edit the value in the `.json` file to change it). The commands use `cheerio` and `yaml`, development dependencies only.

To bring a whole folder up to date, extract every new or changed configuration, then populate every new or changed
data file:

```
npm run extract-all-polldata                          # every .yaml/.yml file in polldata/ (or: ... <directory>)
npm run populate-all-polls                            # then every .json file it wrote
```

`extract-all-polldata` runs `extract-all` on each `.yaml` or `.yml` file directly in the folder (default `polldata/`
at the project root; a relative folder is read from where the command was typed), in name order, so each poll data
file is exactly what `npm run extract-all <config.yaml>` writes. It skips a configuration when the configuration, its
page and its `input_history` file are unchanged since it last extracted it, as recorded in the git-ignored
`devScripts/extract/extract-all-polldata-history.json`. A configuration that fails is reported and the others go on;
the run ends with `Done: <n> extracted, <n> skipped, <n> failed`, lists each failure again, and exits with 1 if any
failed. It never touches the database and needs no `ENV_*` variable. To extract a recorded configuration again, remove
its entry from the history file (or delete the file), or run `npm run extract-all <config.yaml>`, which never reads or
writes the history.

Every branch folder shares one development database, so after a branch with a new migration is merged a server can
refuse to start with `Migration check failed: corrupted migrations: …`. From that folder, `npm run fix-migrations` shows
what it would change and writes nothing; `npm run fix-migrations -- --apply` renames, rolls back or applies migrations in
one transaction until the record matches the folder. It repairs only a database on this machine; see
`devScripts/MIGRATIONS-HOWTO.md`.

Delete polls from the admin page, not in SQL: the app's delete also removes the poll's cached copy, which a SQL `delete`
leaves behind in Valkey, so the Home and other tabs keep listing the poll. After a delete in SQL, `npm run
forget-deleted-polls` (with the server's `ENV_*` variables) removes the cached copy of every poll no longer in the
database and prints how many it removed; it changes nothing in the database.

## File manifest

`npm run file-manifest -- <project>` counts the files of a git project and writes the results as
markdown tables. It needs Node 22 or later and `git` on the path, and it only reads the project.

```
npm run file-manifest -- .            # the current repository
npm run file-manifest -- ../other     # a relative path is resolved from where you typed the command
```

Each run creates `<project>/manifests/YYYY-MM-DD_HH-mm-ss/` (with `-2`, `-3` and so on if that name is
taken) and writes one table per file:

| File | Counts |
|---|---|
| `overall.md` | every file, by file type |
| `not-gitignored.md` | tracked and untracked files that are not ignored |
| `gitignored.md` | ignored files |
| `directories.md` | by top-level folder, as `committed`, `untracked` or `.gitignored`, then by file type |
| `dist.md`, `public.md`, `assets.md` | everything under `dist/`, `dist/public/` and `dist/public/assets/` |
| `src.md`, `tests.md` | everything under `src/` and `tests/` |

The last five are written only when their folder holds files. Every table has the columns file type,
files, lines, comment lines and size in bytes, and ends in a `**Total**` row. Lines are counted for text
files only, size for binary files only, and comment lines for text files in a known language (a line
that holds nothing but a comment). `node_modules`, `node-modules` and `manifests` are left out. Add
`/manifests/` to the project's `.gitignore` to keep the output out of `git status`; this repository
already does. The command prints the output folder, the number of files counted and skipped (missing
files, symlinks, folders, unreadable files) and the reports it wrote, and exits with 1 and writes
nothing when the argument is missing, is not a folder, or is not a git repository.

## Site icon

The browser-tab icon is `src/public/favicon.svg`, with `src/public/favicon.ico` (16, 32 and 48 px) for
browsers that do not read SVG icons. Never edit the ICO by hand: after changing `favicon.svg`, regenerate
it and commit both files together.

```
npx tsx devScripts/favicon-ico.ts
```

It needs Microsoft Edge at its usual install path, or `FAVICON_BROWSER` set to the path of another
Chromium-based browser (Chrome, Brave). It prints
`[favicon] wrote src/public/favicon.ico (16, 32, 48 px, <bytes> bytes)`, or a `[favicon]` message and
exit code 1, leaving the old ICO in place, when the browser is missing, fails or produces no image. It is
not part of `npm run build`.

## Beta-tester recording

A build made with `ENV_VERBOSE_TEST_LOGGING=true` can record how beta testers use the site, so a developer can replay a
visit and see where a tester got stuck. It records only signed-in testers whose addresses are in
`ENV_TEST_LOGGING_EMAILS`; every other visitor loads the small recorder script and nothing else, and nothing is sent.
With the setting off (the default) the built site is exactly as it was: no recorder, no recording library, no route.

- **What is recorded**: what the tester saw and did on each page — the page's layout, clicks, scrolling, typing (as
  masked characters) and page changes — plus named moments: page viewed, vote accepted or refused, poll creation
  started, submitted or abandoned, messages shown, failed requests and script errors. Text on the page and anything
  that looks like an email address are masked; codes and email fields are never recorded.
- **What is not**: canvas drawing, fonts and images; anything while the tab is hidden or after 30 minutes without
  interaction (the recording pauses and resumes). The tester sees no difference and no prompt.
- **Where it goes**: private objects under `recordings/` in the Spaces bucket (on a development machine without
  Spaces, the git-ignored `.recordings/` folder). They are removed after 90 days, at once when the tester deletes
  their account, and, on Spaces, when the account no longer exists.

To record a beta, put the testers' addresses in `test_logging_emails` in `infra/secrets.auto.tfvars`, set
`ENV_VERBOSE_TEST_LOGGING = "true"` in `infra/app.tf`, apply and deploy; set it back to `"false"` and deploy to stop.
The server prints one `[test-recording]` line at start-up saying whether recording is available and where it stores.

On your own machine, look at the recordings with:

```
npm run recordings -- list                         # numbered sittings: tester, start, page loads, duration
npm run recordings -- play 3                       # replay sitting 3 at a printed 127.0.0.1 address
npm run recordings -- play --visit <visit id>      # replay one page load
npm run recordings -- delete --tester <address>    # remove one tester's recordings (type DELETE to confirm)
npm run recordings -- delete --all                 # remove every recording (type DELETE to confirm)
```

The source is the production bucket when the `ENV_SPACES_*` settings are set in your shell, else `.recordings/`;
`play` downloads what it needs into `.recordings/` first. Set `ENV_TEST_LOGGING_EMAILS` in your shell to see
addresses instead of account ids. The replay lists the named moments beside the player; click one to jump to it.

## Email

CrowdPoll sends six messages: the log in email, the create-account invitation, the email-change verification, the
notice to the old address after a change, the notice that an account was deleted, and a poll creator's invitation to a
private poll (with its one reminder). The four with a link also link
the Privacy Policy and the Terms of Service; the two notices carry no link at all. The log in email and the
create-account invitation each carry a four-character code, large under the heading, to be remembered and typed into the
page that is already open: a common four-letter word, or a three-letter word or acronym with a digit from 2 to 9 before
or after it (`BOOK`, `7CAT`, `CAT7`), in capitals or not. A small last line offers a one-time link instead; they
have no button. The code and the link work once, for 15 minutes, and only the newest email's: using either uses up
both. Four wrong tries (`ENV_LOGIN_TRY_LIMIT`) use a code up, though not its link. After 10 wrong tries in 24 hours, over
all its codes, an address cannot log in with a code: its emails carry only the link, which keeps working. The create-account invitation, sent when someone asks to log in with an address that has no account, opens
Create Account for that address from its link; ticking the Terms and pressing Create account creates the account and
logs in, with no second email; a link that can no longer be used falls back to the ordinary Create Account form.
They share one branded layout (`src/email/templates.ts`), come from
`CrowdPoll <no-reply@mail.crowdpoll.vote>`, and name `support@crowdpoll.vote` for questions.

- **Production** sends through Amazon SES (`ca-central-1`) over HTTPS, since DigitalOcean blocks outbound SMTP. The SES,
  DNS (SPF, DKIM, DMARC), inbound forwarding and alarm setup is a one-time task done by hand by the operator.
- **Development** sends through SES too, from `us-east-1` as `no-reply@dev.mail.crowdpoll.vote`, with a separate key that can
  send nowhere else; that region stays in the SES sandbox, so it only mails inboxes you have verified. The setup, including verifying a test inbox, is in
  `specs/20261019-153514-PRODUCTION-EMAIL/quickstart.md` §6.
  The SMTP (Mailtrap) path and the console fallback remain in the code for reference; the tests capture messages and send none.
- Each send logs its type, a masked recipient (`j•••@gmail.com`) and the provider's message id, never the link or the
  code. The code is stored only as an HMAC with the auth secret, never in a subject, preview line or URL.
- The code is entered on the page that sent the email, in the same tab: four boxes appear under the Email address line
  (on Create Account, under the Terms box) with **Send again**, and the login finishes as soon as the fourth character is
  in; upper or lower case, and pasting `K7 M9` or `K7-M9`, work. A code from the create-account invitation opens a Create Account step in place
  (the masked address, the Terms box, **Create account**). Five wrong tries use a code up, and one client may check at
  most 10 codes per email rate-limit window. Reloading the page brings the address and the boxes back without the
  human check, while the code is still waiting (`GET /api/auth/verify-code/pending`).
- A login link logs in at once only in the browser that asked for it (a short-lived `signin_binding` cookie, set for
  both emails); opened anywhere else, a page names the account and asks for one click to confirm. A code works only in
  the browser that asked for it: entered anywhere else it is refused.
- Before launch, `ENV_ALLOWED_EMAILS` limits account creation and login to the listed addresses (and the administrators);
  anyone else is told CrowdPoll hasn't launched yet, and nothing is sent. In production it comes from `allowed_emails` in the
  git-ignored `infra/secrets.auto.tfvars`, as an encrypted variable, and is required there; at launch, remove its check from
  `infra/variables.tf` and leave it empty.
  An entry may be a pattern holding `*`, which stands for any characters except `@`: `*@crowdpoll.vote` admits every
  address at that domain, `qa-*@gmail.com` every Gmail address starting `qa-`, `*@*.crowdpoll.vote` its subdomains.
  A pattern admits everyone with a matching mailbox, so a pattern on a public mail domain opens sign-up to its users.
  Patterns are compared with the address as Gmail reads it (dots and `+tag` dropped), so `john.*@gmail.com` matches
  nothing; write `john*@gmail.com`. An entry without an `@` (`*.crowdpoll.vote`) stops the app. Start-up logs the count
  of each kind and of the administrators, who are always allowed,
  `[auth] Sign-up allowlist on (2 addresses, 1 pattern; 3 administrators always allowed)`.
- **Delivery reports for invitations** are optional. With `ENV_SES_CONFIGURATION_SET` and `ENV_EMAIL_EVENTS_TOPIC_ARN`
  set (both or neither), each invitation and reminder is sent with that SES configuration set and an opaque tag, and
  SES reports what happened to it — delivered, bounced, marked as spam, opened — through an SNS topic to
  `POST /api/email-events`, which accepts only signed messages of that topic. The poll's creator then sees Delivered,
  Seen and Couldn't deliver per invitee. No other email is reported on, and click tracking is never turned on, since it
  would rewrite the invitation link. An address whose owner marked an invitation as spam is remembered so no
  invitation is sent to it again; logging in is not affected. Without the two settings invitations are sent as before
  and the route answers `404`. In development, where no report arrives, `npm run email-event -- <pid> <address>
  delivered|opened|bounced|complaint` (with the server's `ENV_*` variables) records one.
- The three forms that send email carry a hidden field; a request that fills it sends nothing.
- `privacy@crowdpoll.vote` is an ImprovMX alias set up by hand, like `support@`.
- A new account or email change that is a `+tag` (or, for Gmail, dotted) variant of an existing address creates no
  second account.

## Login with Google, Apple, Microsoft and Amazon

- `ENV_SIGNIN_METHOD` is `native` (the email link, the default), `oauth` (the providers only) or `both` (the provider
  buttons above the email form). A provider is on when all its `ENV_OAUTH_*` values are set; some but not all stops the
  app, and `oauth` or `both` with no provider stops it too. Start-up logs the mode and the providers, never a value.
- Every redirect address is built from `ENV_PUBLIC_ORIGIN` (required): `<origin>/api/auth/callback/google`, `…/apple`,
  `…/microsoft`, and `<origin>/api/auth/oauth2/callback/amazon` (Amazon goes through BetterAuth's generic OAuth plugin).
  Only those provider routes are mounted, so the email routes stay CrowdPoll's own in `both`.
- A provider address with the same email key as an existing account logs in to that account and links the provider to
  it, if the account has logged in before and the provider vouches for the address; an Apple Hide My Email address gets
  an account of its own. A new provider account accepts the Terms on its first page.
- Logging in with Google shows your Google profile picture where the default avatar appears, in the header and on the
  Profile card; it follows the picture at Google each time you log in with Google, and goes when the account is deleted.
  Amazon, Apple and Microsoft accounts keep the default avatar. It needs Spaces: without `ENV_SPACES_*`, every account
  keeps the default avatar. A failure to fetch or store the picture never stops the login.
- The Log in card is the one way in for new and returning people alike: it has no Create account link, and under its email
  field says "New to CrowdPoll.vote? Request a one-time Login Code. An account will be created for you.", after the names of
  the login providers that are on, when there are any. An address with no
  account is emailed the create-account link (see Email). The Create Account page stays, for those links and for anyone
  who opens `/create-account`.
- **Stay logged in** applies to every way of logging in. On the Log in card it sits above the provider buttons when there
  are any, and a provider login with it ticked lasts as long as an emailed link's (30 days by default). Left clear, a
  login lasts until the browser closes, or 24 hours at most.
- The Log in card says under each provider's button what that provider shares, and the invitation card says it under its
  buttons. After a login, by a provider or an emailed link, "Logged in as" and the address appear on the Accept Terms card, or for 6 seconds on the first page, beside an
  hourglass whose sand runs out as the message goes.
- Apple's client secret is a JWT the app signs with the Sign in with Apple key (`node:crypto`, ES256) at start-up and
  every 30 days; `GET /.well-known/apple-developer-domain-association.txt` serves the file Apple asks for, once committed
  to `src/public/.well-known/`.
- A refused login lands on `/login?error=<code>` with a message. A provider login sets the `oauth_state` cookie
  for 5 minutes, listed in the Privacy Policy's Cookie Use table.
- Registering the four apps and their secrets is a one-time task for the operator; the redirect addresses above are what
  each provider needs.

## Deploying to DigitalOcean App Platform

The hosting is described in one place, the Terraform configuration under `infra/`: the app `crowdpoll` (the `web` and
`fcaptcha` services, the `/fcaptcha` ingress and the `crowdpoll.vote` domain), the PostgreSQL 18 cluster
`db-pgsql-tor1-crowdpoll` and the Valkey 9 cluster `valkey-tor1-crowdpoll` (each open only to the app), and the Spaces
bucket `crowdpoll-cdn` with its CDN, all in `tor1`. The plugins are pinned exactly (`digitalocean/digitalocean` 2.106.0,
`hashicorp/random` 3.9.1) and `infra/.terraform.lock.hcl` is committed, so every plan uses the same ones.

`web` runs on dedicated 1 vCPU / 2 GiB instances, health-checked at `/healthz`, with a 30-second termination grace
period so a retiring instance finishes writing the votes it holds. Its Valkey is shared by the fleet for sessions,
refresh floors, the request budget, live vote counters, the Live Results registry and the vote queue. The trending and
newest sweeps each publish two objects to the bucket every minute and `npm run publish-assets` uploads the static
assets; the pages then reference all of them through the CDN. OpenSearch is not provisioned: the home search uses
PostgreSQL full-text search.

**What you need.**

- Terraform ≥ 1.6, or OpenTofu ≥ 1.6 if Windows Application Control blocks `terraform.exe`; `terraform version` must
  print a version.
- A DigitalOcean custom-scoped token with create, read, update and delete on apps, databases, CDN and domains, expiring
  in 30 days, set in the session only: `$env:DIGITALOCEAN_TOKEN = "<token>"` (PowerShell). Never write it to a file.
- A Spaces key pair and an SES access key for the sending user.

**The secrets file.** Copy `infra/secrets.auto.tfvars.example` to `infra/secrets.auto.tfvars` (git-ignored) and fill in
`better_auth_secret` (`openssl rand -hex 32`), the SES key, the Spaces key pair, `admins` and `allowed_emails`; a login
provider's `oauth_*` values are set together or left empty, and an empty one adds no setting. A required value left
empty stops `terraform plan` with `<name> must be set in infra/secrets.auto.tfvars.` FCaptcha's two secrets are
generated by Terraform. The cluster sizes default to `db-s-1vcpu-1gb` and can be set in the same file.

**Delivery reports (optional).** To have invitation emails report delivery, set `aws_admin_access_key_id` and
`aws_admin_secret_access_key` in the same file: the key of an IAM user allowed to manage one SES configuration set
and one SNS topic in the sending region. It is the key Terraform itself uses, not the app's sending key, which stays
able to send and nothing else. `infra/email-events.tf` then creates the configuration set, the topic, its
subscription to `https://crowdpoll.vote/api/email-events` and the event destination (delivery, bounce, complaint and
open, never click), and passes the app its two settings. With both left empty nothing is created and nothing is
asked of AWS. On the first apply SNS asks the app to confirm the subscription before the app has been deployed with
the topic's address, so after `npm run deploy` ask once more:
`terraform -chdir=infra apply -replace="aws_sns_topic_subscription.email_events[0]"`.

The IAM user behind `aws_admin_access_key_id` needs this policy, with your account id in place of `<account-id>`.
If the sending key's policy lists resources rather than `"*"`, it also needs the configuration set's ARN
(`arn:aws:ses:ca-central-1:<account-id>:configuration-set/crowdpoll-invitations`) next to its identity, or
tagged invitations are refused.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ManageInvitationConfigurationSet",
      "Effect": "Allow",
      "Action": [
        "ses:CreateConfigurationSet",
        "ses:GetConfigurationSet",
        "ses:DeleteConfigurationSet",
        "ses:PutConfigurationSetDeliveryOptions",
        "ses:PutConfigurationSetReputationOptions",
        "ses:PutConfigurationSetSendingOptions",
        "ses:PutConfigurationSetSuppressionOptions",
        "ses:PutConfigurationSetTrackingOptions",
        "ses:PutConfigurationSetVdmOptions",
        "ses:CreateConfigurationSetEventDestination",
        "ses:GetConfigurationSetEventDestinations",
        "ses:UpdateConfigurationSetEventDestination",
        "ses:DeleteConfigurationSetEventDestination",
        "ses:TagResource",
        "ses:UntagResource",
        "ses:ListTagsForResource"
      ],
      "Resource": "arn:aws:ses:ca-central-1:<account-id>:configuration-set/crowdpoll-invitations"
    },
    {
      "Sid": "ManageEmailEventsTopic",
      "Effect": "Allow",
      "Action": [
        "sns:CreateTopic",
        "sns:DeleteTopic",
        "sns:GetTopicAttributes",
        "sns:SetTopicAttributes",
        "sns:Subscribe",
        "sns:Unsubscribe",
        "sns:ListSubscriptionsByTopic",
        "sns:GetSubscriptionAttributes",
        "sns:SetSubscriptionAttributes",
        "sns:TagResource",
        "sns:UntagResource",
        "sns:ListTagsForResource"
      ],
      "Resource": [
        "arn:aws:sns:ca-central-1:<account-id>:crowdpoll-email-events",
        "arn:aws:sns:ca-central-1:<account-id>:crowdpoll-email-events:*"
      ]
    }
  ]
}
```

**Plan and apply.** In `infra/`: `terraform init`, `terraform fmt -check`, `terraform validate`, then `terraform plan`
to review every change (secrets show as `(sensitive value)`), and `terraform apply` to make them. A second `plan` right
after an apply should report `No changes.` A change to the hosting is a change to `infra/`, reviewed in a plan; nothing
is changed in the console.

**The state.** Terraform keeps its record of the resources in `infra/terraform.tfstate` (git-ignored). It holds every
secret in plain text: back it up in encrypted form (for example as a password-manager attachment) after each apply, and
keep it and `infra/secrets.auto.tfvars` out of cloud-synced folders. A lost state is restored from that backup. Each
clone has its own state file, so run Terraform only from the checkout that holds the real one: in another clone the
plan offers to create the whole stack again, and an apply there would duplicate it.

**The one-time switch-over** from the hand-made stack: note the old clusters' sizes; fill the secrets file and check
the plan; in the console delete the old app, the two clusters, the bucket's CDN endpoint and then the emptied bucket,
and remove any A/AAAA or CNAME record the old app left in the `crowdpoll.vote` zone (keep the SES records); run
`terraform apply`, fixing and applying again after a failure; check the site, the human check, a login email and the
CDN assets; then revoke the old SES and Spaces keys. The Spaces key has Full Access (all buckets): Terraform reads the bucket's
own settings when it plans, which a key limited to the bucket may not do. The old data is not kept.

**Releasing a new version.** Autodeploy is off on both services: pushing `main` deploys nothing. Merge to `main`, then
run `npm run deploy` (`npm run deploy -- --app <name>` for another app) with `DIGITALOCEAN_TOKEN` set. It starts a
deployment of the branch's latest commit, prints each phase, and exits 0 when it is `ACTIVE`, 1 when it ends in
`ERROR` (naming the failed step), `CANCELED` or `SUPERSEDED`, after 30 minutes, or on an API error, and 2 without a
token. The build runs `npm ci --include=dev && npm run build && npm run publish-assets && npm prune --omit=dev` and
then `npm start`; `NODE_ENV=production` is set at build and run time, and the custom build command prunes
devDependencies itself at the end. `tsx` is a dependency, so `npm run reconcile` still works from the console.

**Readable client files.** The build shortens the site's own scripts, style sheets and pages and moves the scripts'
text into an encoded table, so the released code is hard to read; it is a deterrent, not a secret, since a browser
must be able to run it. The build stops, releasing nothing, when a file comes out unchanged or broken or the
compressed total grows. To release the files as written (for example to rule the transformation out while chasing
a fault), add `ENV_OBFUSCATE_ASSETS = "off"` to the web component's settings in `infra/app.tf` and run
`npm run deploy`; remove the line and deploy again to restore. To trace an error from the live site, check out the
released commit, run `npm run build -- --source-maps`, and attach `dist-maps/<script>.js.map` to the script in the
browser's developer tools.

**A second plan that is not clean.** App Platform returns secret settings encrypted. If a `plan` right after an apply
keeps showing changes limited to the secret settings, that is a gap in the provider, not a change: it is recorded here,
and any other difference is a real one. Recorded outcome: not yet checked against the live app.

**The FCaptcha service.** The second service, `fcaptcha`, is built from `fcaptcha-server/` (FCaptcha
`@webdecoy/fcaptcha` 1.46.1 in its standalone Node.js server mode, started by `start.js`), one instance (autoscaling 1–1) and
health-checked at `/health`. The app's ingress sends `/fcaptcha/*` to it, prefix removed, and everything else to `web`,
so the widget and its calls stay on the site's own domain. It keeps its short-lived state in the same Valkey, database 1.
Its settings carry the `ENV_FCAPTCHA_` prefix, which `start.js` maps to FCaptcha's own names (FCaptcha's names set
directly stop it). Terraform generates `ENV_FCAPTCHA_SECRET` and `ENV_FCAPTCHA_VERIFY_SECRET` (64 random characters
each) and gives the verify secret to both services; `ENV_FCAPTCHA_SITE_KEYS` includes `web`'s `ENV_FCAPTCHA_SITE_KEY`,
`ENV_FCAPTCHA_ALLOWED_HOSTNAMES` is built from the app's domains, `ENV_FCAPTCHA_REDIS_URL` points at Valkey
database 1 and `ENV_FCAPTCHA_TRUSTED_PROXIES` adds App Platform's proxy range, so FCaptcha sees each visitor's address. The human check is on in production (`ENV_FCAPTCHA_ENABLED=1`). To run it locally:
`npm run fcaptcha` from the repository root (it installs `fcaptcha-server/`'s packages on first use, serves site key `dev`
for `localhost` on port 3001, and prints a verify secret unless `ENV_FCAPTCHA_VERIFY_SECRET` is already set), and set the four
`ENV_FCAPTCHA_*` values (commented out in the launch templates) with that verify secret; with `ENV_PUBLIC_ORIGIN` on `localhost` the web app forwards
`/fcaptcha/*` to `ENV_FCAPTCHA_URL` itself, standing in for the ingress, so the widget appears locally. Passes are not yet tied to the visitor's address: that is turned on
once the address header App Platform passes on has been confirmed on a deployed app.

**Search engines.** `/robots.txt` lets crawlers read the home page, `/poll/*`, `/privacy` and `/terms` and keeps them off
the API and the account pages, which also carry `noindex`. `/sitemap.xml` lists the home page and every public open or
closed poll with its last change, rebuilt at most every 5 minutes and split into `/sitemap-<n>.xml` parts above 50,000
addresses. Submit `https://crowdpoll.vote/sitemap.xml` in each search engine's webmaster console.
**Link previews.** A poll's link pasted into Google Messages, WhatsApp, iMessage, Slack, Facebook Messenger or
Instagram previews as a card: the poll's title, a one-line description and the site's brand image (the logo's speech
bubble and figures on white, 1200 × 630), whether the poll is public or private, because the login page a private poll's link
leads to carries them in its head. The description is the subtitle, a dash, then the message of the poll's sharing
mode with its line breaks turned into spaces: the **Link Preview Message** of an *Anyone you send the link to* poll
(Step 1, under *Anyone you send the link to*, up to 100 characters, reviewed like the notes), or the Custom Email Message of an
*Only people you invite* poll; a poll with neither subtitle nor message shows
"You have been invited to vote in this poll." (`ENV_DEFAULT_LINK_PREVIEW_MESSAGE`). Anyone holding the link can
read those fields, and so can the apps' preview servers; a card an app has already stored for a link shared earlier is
not refreshed. Facebook Messenger and Instagram obey `/robots.txt`, which admits Meta's preview crawler to the login
page, and show the card once that crawler has re-read the site, up to a day after a deployment.

Operational notes:

- `/healthz` always answers `200` (so the load balancer never removes an overloaded instance)
  and reports whether the cache answered, how many requests the instance shed by kind,
  how many votes were refused for exceeding the per-address cap, and how many logins went
  ahead without a human check because FCaptcha could not be reached (`humanCheckSkipped`).
- `[human-check]` log lines mark each refused login start and each one let through while
  FCaptcha was unreachable, with the address masked; a rising skip count means the service is down.
- An instance that cannot reach the cache answers every vote, search, refresh and Live
  Results request with `503` and a `Retry-After`, keeps serving pages, and pauses its sweeps
  until the cache is back.
- Every sweep (screening, schedule, counter flush, trending, newest, search index, bookmark
  expiry, nightly reconcile, budget controller, profile picture removal) runs on one instance at a time; the vote writer
  runs on every instance.
- `[abuse]` log lines mark addresses that exceeded `ENV_MAX_VOTES_PER_IP_PER_MINUTE`;
  `[controller]` lines show the request rate against the budget and the current multipliers.

## Configuration

All settings are `ENV_*` environment variables. Intervals are in milliseconds unless noted.
At start-up the server prints `[config] <NAME> was not found, using default value: <VALUE>.` for each setting it left at
its default, `none (…)` naming the fallback for one with no value; the SMTP settings appear only with `smtp`, the
provider settings only with `oauth` or `both`, and administrator addresses are masked.

| Variable | Default | Description |
|---|---|---|
| `ENV_PORT` | `8080` | HTTP port |
| `ENV_PUBLIC_ORIGIN` | — (required) | The site's origin, no path (`https://crowdpoll.vote`; `http://localhost:8080` in the templates); every provider redirect address is built from it |
| `ENV_DATABASE_URL` | `postgres://localhost:5432/app01` | PostgreSQL connection string |
| `ENV_DATABASE_CA_CERT` | unset | PEM of the CA that signed the database server's certificate (on DigitalOcean the database component's `CA_CERT`); the connection is then verified against it. Unset on a local database |
| `ENV_VALKEY_URL` | unset | Valkey/Redis URL; unset → in-process cache and queue |
| `ENV_OPENSEARCH_URL` | unset | OpenSearch endpoint; unset → PostgreSQL full-text search |
| `ENV_SPACES_BUCKET`, `ENV_SPACES_REGION`, `ENV_SPACES_KEY`, `ENV_SPACES_SECRET`, `ENV_SPACES_CDN_URL` | unset | Spaces bucket for the TRENDING and Newest objects, the assets and Google profile pictures; all five or none |
| `ENV_SPACES_ALLOW_LOCAL_ORIGIN` | unset | `1` lets a local `ENV_PUBLIC_ORIGIN` (localhost, 127.0.0.1, [::1]) use the `ENV_SPACES_*` settings; otherwise that pairing stops the app, so a development machine cannot overwrite the deployment's TRENDING and Newest objects |
| `ENV_BETTER_AUTH_SECRET` | — (required, ≥ 32 chars) | Session signing secret |
| `ENV_ADMINS` | unset | Comma-separated administrator addresses. Unset: no administrators. Production: `admins` in the git-ignored `infra/secrets.auto.tfvars` |
| `ENV_SIGNIN_METHOD` | `native` | `native` (log in email: code and link), `oauth` (login providers only) or `both` |
| `ENV_MAX_SIGNIN_COOKIE_DURATION` | `2592000000` | Longest stay-logged-in session (30 days) |
| `ENV_STAY_SIGNED_IN` | `0` | `1` → the login page's "Stay logged in" box starts ticked; anything else leaves it clear |
| `ENV_EMAIL_TRANSPORT` | `smtp` | `smtp` (development) or `ses` (production); `ses` requires the three `ENV_SES_*` values |
| `ENV_SES_REGION` / `ENV_SES_ACCESS_KEY_ID` / `ENV_SES_SECRET_ACCESS_KEY` | — | Amazon SES region and sending key |
| `ENV_SMTP_HOST` / `ENV_SMTP_PORT` / `ENV_SMTP_USER` / `ENV_SMTP_PASS` | Mailtrap sandbox / `2525` / — / — | Development mail; without user and password each message is logged to the console |
| `ENV_EMAIL_FROM` | `CrowdPoll <no-reply@mail.crowdpoll.vote>` | Sender of every message |
| `ENV_DEFAULT_LINK_PREVIEW_MESSAGE` | `You have been invited to vote in this poll.` | Shown under a poll's shared link in messaging apps when the poll has neither a subtitle nor a message; blank or over 300 characters stops the site |
| `ENV_EMAIL_SEND_TIMEOUT` | `10000` | Longest one send may take before it counts as failed |
| `ENV_EMAIL_ASSET_ORIGIN` | unset | Origin the emails' brand picture (`email-brand.png`) is loaded from (development: `https://crowdpoll.vote`, since mail apps cannot reach `localhost`); unset → the link's origin |
| `ENV_ALLOWED_EMAILS` | unset | Comma-separated addresses, or patterns with `*` (`*@crowdpoll.vote`), allowed to create an account and log in before launch; administrators always are. Unset or empty: everyone. An invalid entry stops the app. Production: `allowed_emails` in the git-ignored `infra/secrets.auto.tfvars`, set as an encrypted variable |
| `ENV_OAUTH_GOOGLE_*`, `ENV_OAUTH_MICROSOFT_*`, `ENV_OAUTH_AMAZON_*` (`CLIENT_ID`, `CLIENT_SECRET`) | — | Login provider credentials; a provider is on when both are set |
| `ENV_OAUTH_APPLE_CLIENT_ID` / `_TEAM_ID` / `_KEY_ID` / `_PRIVATE_KEY` | — | Sign in with Apple: the Services ID, team, key id and the key's PEM (`\n` pairs read as line breaks) |
| `ENV_EMAIL_RATE_LIMIT_WINDOW_MINUTES` / `ENV_EMAIL_RATE_LIMIT_MAX_REQUESTS_PER_WINDOW` | `15` / `2` | Email-sending rate limit (window in **minutes**) |
| `ENV_LOGIN_TRY_LIMIT` | `4` | Wrong tries that use up one emailed login code, from 1 to 10; anything else stops the app. Apart from it, an address is refused every code after 10 wrong tries in 24 hours, and only the emailed link logs in |
| `ENV_SCREENING_CALL_TIMEOUT` | `10000` | Bound on one screening call |
| `ENV_POLL_APPROVAL_SWEEP_INTERVAL` | `5000` | Screening sweep interval |
| `ENV_POLL_DATE_CHECK_SWEEP_INTERVAL` | `60000` | Schedule sweep interval |
| `ENV_POLL_EDIT_HEARTBEAT_INTERVAL` | `10000` | Editing-page heartbeat |
| `ENV_MAX_ACCEPTABILITY_SCREENING_ATTEMPTS` | `10` | Screening attempts before a poll is rejected |
| `ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL` | `5000` | Admin list refresh |
| `ENV_PARTICIPANTS_VIEWPORT_SIZE` | `10` | Rows per page in the admin card's Invitees list |
| `ENV_MAX_INVITATIONS_PER_DAY` | `200` | Invitation and reminder emails per poll creator in any rolling 24 hours; the rest wait |
| `ENV_MAX_PRIVATE_POLL_VOTERS` | `100` | Voter ceiling on a private poll |
| `ENV_MIN_CHOICES` / `ENV_MAX_CHOICES` | `2` / `50` | Choices a poll may be published with |
| `ENV_SESSION_CACHE_TTL` | `300000` | How long a session lookup is served from the cache |
| `ENV_MAX_POLLS_SEARCH_RESULTS` | `200` | Cap on search results, personal-tab rows and overlay ids |
| `ENV_MAX_POLLS_ADMIN_SEARCH_RESULTS` | `200` | Cap on admin search results and the unfiltered admin list |
| `ENV_MAX_TRENDING_POLLS` | `200` | Polls on the TRENDING tab |
| `ENV_TRENDING_POLLS_RECOMPUTE_SWEEP_INTERVAL` | `60000` | TRENDING recompute and publication interval; the published lifetime (`max-age`) is the smaller of it and 10 s |
| `ENV_MAX_NEWEST_POLLS` | `50` | Polls on the Newest tab; at most `ENV_MAX_POLLS_SEARCH_RESULTS` |
| `ENV_NEWEST_POLLS_RECOMPUTE_SWEEP_INTERVAL` | `60000` | Newest recompute and publication interval (at least 1000); the published lifetime is the smaller of it and 10 s |
| `ENV_LINE_GRAPH_MIN_VOTE_PERCENTAGE` | `1` | Current share (whole percent) a choice needs to be drawn on the vote history graph; `0` draws every choice |
| `ENV_LINE_GRAPH_REFRESH_INTERVAL` | `60000` | How often an open vote history graph refreshes, and how long the server keeps one poll's graph (ms); never below `ENV_MIN_LIVE_REFRESH_INTERVAL` |
| `ENV_MIN_LIVE_REFRESH_INTERVAL` | `2000` | Floor between two Live Results refreshes per visitor |
| `ENV_MIN_MANUAL_REFRESH_INTERVAL` | `5000` | Floor between two manual refreshes per visitor |
| `ENV_MIN_SEARCH_REFRESH_INTERVAL` | `2000` | Floor between two searches per visitor |
| `ENV_MIN_VOTE_REFRESH_INTERVAL` | `2000` | Floor between two votes per session |
| `ENV_MANUAL_REFRESH_BURST` | `5` | Manual requests a visitor may make back to back before the floor applies |
| `ENV_SEARCH_BURST` | `3` | Searches a visitor may make back to back before the floor applies |
| `ENV_MAX_VOTES_PER_IP_PER_MINUTE` | `600` | Votes per address per minute before refusal |
| `ENV_LIVE_RESULTS` | `0` | `1` → Live Results is offered (its tab, the cards' control and `/api/live/*`); `0` or none → it is not, and the routes answer `404`; any other value stops the app |
| `ENV_MAX_LIVE_RESULTS_PER_USER` | `5` | Polls in the Live Results tab |
| `ENV_LIVE_RESULTS_MAX_IDLE_TIME` | `1800000` | Idle time before Live Results asks whether to continue |
| `ENV_SERVER_MAX_REQUESTS_PER_INSTANCE_PER_SECOND` | `1250` | Dynamic requests per second each live instance adds to the budget |
| `ENV_SERVER_MAX_REQUESTS_PER_SECOND` | `15000` | Cap on the fleet's budget |
| `ENV_SERVER_MAX_SEARCH_PER_SECOND` | `2000` | Search-engine queries per second before searches are stretched |
| `ENV_SERVER_MAX_SEARCH_FALLBACK_PER_SECOND` | `200` | The same while PostgreSQL full-text search serves |
| `ENV_BUDGET_CONTROLLER_SWEEP_INTERVAL` | `1000` | Controller tick; must not exceed the smallest floor |
| `ENV_MAX_REFRESH_AND_SEARCH_STRETCH` | `8` | Largest multiplier on the search and manual floors |
| `ENV_BUDGET_LOWER_THRESHOLD_PERCENT` | `80` | Load below this share of the budget relaxes the multipliers |
| `ENV_INSTANCE_MAX_INFLIGHT` | `200` | Requests in flight on one instance before it sheds |
| `ENV_INSTANCE_MAX_EVENT_LOOP_LAG` | `100` | Event-loop lag (ms) before an instance sheds |
| `ENV_SHED_RETRY_AFTER` | `2000` | `Retry-After` handed out with a `503` |
| `ENV_COUNTER_FLUSH_SWEEP_INTERVAL` | `10000` | How often live vote counters are written to poll rows |
| `ENV_INVITATION_SWEEP_INTERVAL` | `30000` | How often pending invitation emails of open polls are picked up |
| `ENV_INVITATION_RESEND_WAIT` | `86400000` | How long after an invitation email its one reminder may be sent (ms; 24 hours) |
| `ENV_SES_CONFIGURATION_SET` | unset | The SES configuration set named on invitation emails, and on no other email, so their delivery is reported; set together with `ENV_EMAIL_EVENTS_TOPIC_ARN`, with the `ses` transport only |
| `ENV_EMAIL_EVENTS_TOPIC_ARN` | unset | The only SNS topic whose messages `POST /api/email-events` accepts; unset → the route answers `404` and invitations are sent untagged |
| `ENV_VOTE_BATCH_SIZE` | `500` | Votes written per batch |
| `ENV_VOTE_QUEUE_LAG_NOTICE` | `2000` | Writer lag above which a vote is reported as queued |
| `ENV_SEARCH_CACHE_TTL` | `10000` | How long identical searches are answered from the cache |
| `ENV_OUTBOX_DRAIN_SWEEP_INTERVAL` | `15000` | How often changed polls are pushed to the search index |
| `ENV_MAX_BOOKMARKS_PER_USER` | `200` | Bookmarks per visitor |
| `ENV_BOOKMARK_EXPIRY_MONTHS` | `6` | Months of closure or inactivity before a bookmark is removed |
| `ENV_PAGE_LOADS_PER_MINUTE` | `120` | Page loads per session (or address) per minute before a notice |
| `ENV_DEVICE_EVENTS_ENABLED` | `false` | `true` records a device fingerprint at each login and vote, once the current Terms are accepted; any other value but `false` stops the app. To turn it on in production, confirm every account is a test user and tell them what is recorded, then set it in `infra/app.tf`, apply and deploy |
| `ENV_DEVICE_EVENTS_KEY` | unset | The key fingerprints are hashed with, at least 32 characters, required when collection is on (`device_events_key` in `infra/secrets.auto.tfvars`, which Terraform requires even while collection is off). Never logged or published |
| `ENV_VERBOSE_TEST_LOGGING` | `false` | Read by `npm run build` and by the server: `true` → the build adds the beta-tester recorder to every page and the server accepts recordings from the testers in `ENV_TEST_LOGGING_EMAILS` (see [Beta-tester recording](#beta-tester-recording)); `false` or unset → the built site is unchanged. Any other value stops the build and the app; `true` in production without the `ENV_SPACES_*` settings stops the app. Changing it needs a deploy |
| `ENV_TEST_LOGGING_EMAILS` | empty | Comma-separated addresses of the beta testers whose visits are recorded while `ENV_VERBOSE_TEST_LOGGING` is on; empty records nobody. Production: `test_logging_emails` in the git-ignored `infra/secrets.auto.tfvars` |
| `ENV_OBFUSCATE_ASSETS` | unset | Read by `npm run build` only, never by the running app: unset or `on` → the site's own scripts, style sheets and pages are released transformed (hard to read); `off` → they are released as written; any other value stops the build. Left unset in `infra/app.tf` |
| `ENV_FCAPTCHA_ENABLED` | unset | `1` turns on the human check before login (the self-hosted FCaptcha service); anything else leaves it off. When on, the three below are required |
| `ENV_FCAPTCHA_URL` | unset | Where the web service reaches FCaptcha, server to server (`${fcaptcha.PRIVATE_URL}` in `infra/app.tf`) |
| `ENV_FCAPTCHA_SITE_KEY` | unset | The site key the widget is drawn with (public; one of the FCaptcha service's `ENV_FCAPTCHA_SITE_KEYS`) |
| `ENV_FCAPTCHA_VERIFY_SECRET` | unset | The credential for FCaptcha's token check; the same name and value on the FCaptcha service. Production: an encrypted variable |
| `ENV_FCAPTCHA_PORT` | unset | Set on the FCaptcha service, not on `web`: the port it listens on (`8080` in `infra/app.tf`, `3001` locally) |
| `ENV_FCAPTCHA_SECRET` | unset | FCaptcha service only: the key passes are signed with, at least 32 random bytes. Production: an encrypted variable |
| `ENV_FCAPTCHA_SITE_KEYS` | unset | FCaptcha service only: comma-separated site keys it accepts (`crowdpoll`) |
| `ENV_FCAPTCHA_ALLOWED_HOSTNAMES` | unset | FCaptcha service only: the page hosts passes may be minted for (`crowdpoll.vote`) |
| `ENV_FCAPTCHA_REDIS_URL` | unset | FCaptcha service only: its shared state, Valkey database 1; unset → in memory, one instance |
| `ENV_FCAPTCHA_TRUSTED_PROXIES` | unset | FCaptcha service only: CIDRs whose forwarding headers are believed; production adds App Platform's `100.64.0.0/10`; unset → loopback and private ranges |
| `ENV_FCAPTCHA_INSECURE_DEV_MODE` | unset | FCaptcha service only: `1` signs with a public key so it starts without `ENV_FCAPTCHA_SECRET`; local use only |

## Poll visibility settings

An administrator sets who may see and vote on a poll in the first step of the poll card's
wizard, **Who can vote**. Its three options store these settings:

| Setting | Options | Meaning |
|---|---|---|
| **Poll Visibility** | `Public Poll` / `Private Poll` | A public poll can appear on TRENDING and in search results for everyone. A private poll reaches only the people it is shared with, through their My PRIVATE POLLS tab |
| **Sharing Mode** (private polls only) | `Anyone With The Link` / `Invitation Only` | Whether anyone holding the poll's link may take part, or only the addresses on its invited list |
| **Anonymous Votes** (private polls only) | `Yes` / `No` | `Yes` (the default) hides who voted for which choice, `No` shows the names, without addresses, in the **Who voted** panel of the maximized poll to everyone who may see its results — its creator, its invitees, people it was shared with by link — and to administrators. A public poll never shows names |

**Anyone you send the link to** is `Private Poll` with `Anyone With The Link`, **Only people
you invite** is `Private Poll` with `Invitation Only`, and **Everyone on CrowdPoll** is
`Public Poll`. A private poll also offers the Yes / No setting **Users can see who voted for what**, which
stores **Anonymous Votes** (`Yes` while it is No, the default). All three freeze once the poll has
received its first vote — deleting votes does not unfreeze them — so the terms voters took
part under cannot change afterwards.

## API

The full machine-readable contract lives in [`postman/openapi.json`](postman/openapi.json)
(OpenAPI 3.1) and is kept in sync with the routes by a test. Requests that cost the fleet
something — votes, searches, tab refreshes, Live Results — answer `429 too-soon` when sent
before that visitor's floor and `503 busy` when an instance is overloaded; both carry
`retryAfterMs` and a `Retry-After` header, and every successful answer carries
`nextRefreshMs`, the interval the visitor should wait before the next request of that kind.

`GET /api/me/polls/:pid/voters` is the only answer that carries voters' names: signed in, `private, no-store`,
and `404` unless the poll is a published private poll with **Anonymous Votes** `No` that the caller may see the
results of (or the caller is an administrator).
