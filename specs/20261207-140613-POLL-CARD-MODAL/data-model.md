# Data Model: Poll Card Dialog on Phones

No database table, column, migration, API field, cookie or browser-storage key changes. The state below lives in the
page only.

## Card dialog (`window.CardDialog`, `cardDialog.js`)

At most one dialog per page.

| Field | Meaning |
|---|---|
| `element` | The card element shown in the dialog, or `null` when closed |
| `labelledBy` | The id of the card's title element, for `aria-labelledby` |
| `returnFocus` | The element (the poll's row button) that gets the focus back on close |
| `onDismiss(reason)` | The list's handler. `reason` is `"scrim"`, `"escape"` or `"back"` |
| `grown` | The tallest height (px) the card has had since this open. Written to `--card-dialog-grown`; reset on open |
| `historyPushed` | Whether this open's history entry is still on the stack |
| `closingByCode` | Set while `close()` pops the entry, so the following `popstate` is ignored |
| `inerted` | The `body` children made inert at open, restored at close |

**Transitions**

```text
closed --open(element)--> open            push history entry, inert page, lock scroll, observe size
open   --content grows--> open            grown = max(grown, card height)
open   --scrim/Escape/back--> onDismiss   the list decides (R8); refused "back" pushes the entry again
open   --close()--> closed                pop entry (unless it came from "back"), restore inert, unlock, stop observing
```

## Open card (the list, `manageList.js` / `adminList.js`)

Today's `openPid` and `controllers` are unchanged. One new piece of state:

| Field | Meaning |
|---|---|
| `phoneQuery` | `matchMedia("(max-width: 640px)")`. Its `matches` value decides where `openResult` puts the card; its `change` event moves an open card between the panel and the dialog |

## Step completeness (the card, `manageCard.js` / `adminCard.js`)

Derived on each render of the Step tabs. Nothing is stored.

| Step | Complete when |
|---|---|
| 1 Who | always |
| 2 Title | `titleIsSet()`: the title is neither empty nor the placeholder |
| 3 Choices | `choicesProblem() === ""` (at least the minimum number of choices) and `duplicateMessage() === ""` (none repeated) |
| 4 View | always |
| 5 How | always |
| 6 When | `scheduleProblem() === ""`: start before end, the end in the future; on an existing poll only changed dates are checked |

Each circle's class is `is-current` (the step shown), else `is-complete`, else `is-incomplete`.
