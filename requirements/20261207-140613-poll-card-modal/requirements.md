Start a new spec for these requirements called `20261207-140613-POLL-CARD-MODAL`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

# Initial High-Level Requirements

I have been working hard and tediously to try to get the Poll Card in Poll Management/Poll Adminstration section  
to fit in the viewport on a typical phone device,  
however, it is proving difficult with the site header,  
and the main Tab Bar menu always taking up space at the top.  

The header and menu must remain.  

So, the decision is to make the Admin/Management Poll Card,  
modal displayed over the main content.  

This feature applies to phone devices, and all user types. 

The top border will be aligned with the bottom border of the site header.  
This ensures that the header is always visible, and clickable.  

The dialog will first appear when a row in the zebra-striped poll list is clicked/tapped.  

The width of the dialog will be determined as it is now.

The height of the dialog will be determined dynamically according to these rules:  
- the top of the dialog will be aligned with the bottom border of the site header  
- when the non-edit card is first rendered after clicking a row of the zebra-striped poll list, its height will be just enough to fit its content without exceeding the viewport height  
- if the height dialog needs to exceed the viewport height, it will be scrollable within the viewport, i.e. the bottom border of the dialog will align with the bottom of the viewport  
- if the user clicks/taps a link to enter into edit-mode, and the numbered Step edit panel requires more height than the current dialog offers, the dialog will grow, up to the limit of the viewport height, and will become scrollable if necessary  
- each time a new numbered Step edit panel is rendered, the dialog will increase its height according to the rules above  
- the height will never decrease after the dialog has started rendering

The ways that the modal dialog can be closed are:  
- click/tap "Save"
- click/tap "Cancel"
- click/tap outside the modal dialog
- press the "Escape" key (if using a keyboard)
- click/tap the "Go Live" button 
- click/tap "Delete This Poll" or trash can icon, followed by "delete this poll" in the confirmation dialog   


The requirements below, apply to all devices and all user types:  

The numbered Step tab items will all be rendered in their clickable color,  
as "Choices (3)" is in the following screen shot.  
![alt text](image.png)  

When the settings on a step have been configured sufficiently (either in the current edit session, or previously),  
the Step number circle will have a check mark in it.  
This is currently done only after the Step has been visited in the current edit session.  

The row with the buttons: "Save", "Cancel", "Go Live" will always be rendered at the bottom of the modal dialog,  
and no nlonger at the top of the dialog. 



## Decisions From The Requirements Report (2026-12-07 3:56 PM)

- **Header and Tab Bar (IN1)**: "the header and menu must remain" means both stay on the page;  
  the open dialog covers the main Tab Bar (and the management head and list), and only the site header stays visible and usable;  
  the Tab Bar shows again as soon as the dialog closes.  
- **Go Live (AM4)**: both "Go Live" buttons, the one in the edit face's button row and the read-only face's "Last step: Click "Go Live"" button, close the dialog once going live succeeds;  
  on failure the dialog stays open and shows the error on the card.  
- **Tapping the header (AM5)**: "outside the dialog" means the scrim below the header only;  
  a tap on the header does what it always does, and the dialog stays open unless that action leaves the page;  
  a link that leaves the page still asks "Discard changes?" first when there are unsaved edits.  
- **Messages after closing (UA2)**: when Save, Go Live or Delete succeeds, the dialog closes, the list refreshes, the poll's row is scrolled into view, and the message appears in a snackbar;  
  when the request fails, the dialog stays open with the error on the card, as today;  
  cancelling the Delete confirmation leaves the dialog open.  
- **Back button (UA3)**: opening the dialog pushes one history entry;  
  Back closes the dialog exactly as a tap outside does;  
  closing it any other way removes that entry.  
- **Other ways a card opens (UA4)**: on a phone, Create New Poll and the `?PID=` deep link (with or without `&edit=1`) open the card in the dialog;  
  a list with exactly one poll no longer opens its card automatically on a phone.  
- **Viewport changes (UA5)**: the height cap is the dynamic viewport (`100dvh`) less the header;  
  the on-screen keyboard does not resize the dialog (the focused field scrolls into view inside it);  
  when the cap shrinks (rotation, header height), the height shrinks to the new cap only;  
  when the layout crosses 640px while a card is open, the card moves between the dialog and the inline panel, keeping its state.  
- **Dialog semantics (UA6)**: a hand-built `role="dialog"` `aria-modal="true"` element, labelled by the poll title, above a scrim that starts at the header's bottom (not the native `<dialog>`, which would make the header inert);  
  the page behind does not scroll;  
  focus moves into the dialog on open, Tab cycles within the dialog and the header, and focus returns to the row on close;  
  the row keeps its "open" highlight while its card is shown.  
- **Current step (UA7)**: the current step keeps its number inside its ring;  
  its ✓ appears when the user moves to another step.  
- **Invitees panel and review note (UA8)**: the invitees panel moves above the button row;  
  the note "Saving sends your poll to be reviewed again." stays directly above the row;  
  the Cancel / Save / Go Live row is always the last thing in the card.  
- **Step tab colours (AM1)**: every non-current Step tab has a control-colour ring and a control-colour label in regular weight;  
  the current step keeps its 3px ring and bold label;  
  a sufficient step is a filled control-colour circle with ✓;  
  no Step tab is ever greyed out or disabled.  
- **Check marks (AM2)**: a step shows ✓ whenever its settings are valid, whether or not it has been visited:  
  Title once a title is set, Choices once there are enough choices and none is duplicated, When once the schedule has no problem;  
  Who, View and How always hold valid settings, so they show ✓ from the start, even on a brand-new poll;  
  a ✓ goes away as soon as its step becomes invalid.  
- **Button row position (AM3)**: in the phone dialog the Cancel / Save / Go Live row is pinned (sticky) to the bottom of the dialog's visible area while the content scrolls;  
  on wider screens it is the last element of the inline card;  
  there is no button row at the top at any width.  
- **Closing while editing (UA1)**: in edit mode, a tap outside the dialog and Escape act exactly as Cancel:  
  "Discard changes?" when there are edits ("Keep editing" leaves the dialog open), then the edit session is released and the dialog closes.  
- **Code base (NC1)**: this feature builds on `voting2` once its VOTING-FACE-INSTRUCTIONS tweaks are committed and pushed;  
  `poll-card-modal` is re-created from that `origin/voting2` before `/speckit-specify`.  
