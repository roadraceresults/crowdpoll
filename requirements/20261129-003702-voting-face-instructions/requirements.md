Start a new spec for these requirements called `20261129-003702-VOTING-FACE-INSTRUCTIONS`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

# Initial High-Level Requirements

1. "Cast Your Vote" button will be removed from the Poll Card. This will allow the height of a poll card on the Home Page to be reduced.  

Resolved (NC1): Requirements 1 and 2 apply to every poll card, compact and maximized, on every tab (Home, Your Polls, Shared With You, Your Votes, Trending, Following, Search) and on `/poll/<pid>`.  

Resolved (UA3): the bars take over every role of "Cast Your Vote":  
opening the voting face is one function the bars call, with the same checks (sign-in, editing, blocked);  
during the refresh hold after a vote a bar click does nothing;  
where a vote can be cast each result row is a button named "Vote: <choice>", reachable by Tab and opened by Enter or Space;  
the front button's sizers ("Submit vote(s)", "Remove vote") go, and Live Results takes the action row alone.  
  
2. On the Home Page Poll Card,  
clicking on a bar,  
goes straight to the "Voting Face",   
which is either the Home Page Voting Face or the Maximized Voting Face - based on the current rules.   
A new rule will be added: 
if the number of displayed bars is greater than 10 
then the view will be the Maximized Voting Face.  

Resolved (AM1): "displayed bars" counts the voting face's bars: every choice, plus the add-your-own row when it shows;  
more than 10 joins today's rule (`ballotOpensMaximized()`) as an "or".  

if a vote has not been cast yet, and the choice for the bar that was clicked is not visible then the Voting face will be scrolled to make the clicked choice visible,    
and the bar clicked will then be selected.  
   
else if one or more votes have already been cast, the Poll Card will be displayed with its default position which is at the top.  

Resolved (AM5): after a vote, a bar click only opens the voting face: the recorded vote stays selected, the ballot opens at its top, and Cast stays disabled until the voter changes something.  

Resolved (UA7): the clicked choice is scrolled to only when it is out of sight: a compact ballot scrolls its own area, a maximized one scrolls the window, so the row ends clear of the fixed header;  
otherwise the ballot opens at its top as today;  
the selected row takes the focus.  

Resolved (UA1): a guest's click on a bar does what "Cast Your Vote" did: it sends them to log in;  
the maximize icon and the title still open the maximized results for a guest.  

Resolved (UA2): where no vote can be cast (closed, waiting to open, being edited, a viewer who may not vote, the Search tab), a bar keeps today's behaviour, and the closed, editing, state and blocked messages show in the action row as today;  
"More choices" still opens the maximized view on the voted choices.  

4.  
On the voting face,  
the font color of the text on a selected choice bar(s) will all be white.  
Regardless of which level of contrast is being used,  we asked users on phones and computers,  
and they found the white text is more visible when tested on a bar that is currently using black.   

Resolved (IN2): every selected row's text (and its mark) is white, in both schemes;  
a selected row's fill is its bar's fill, darkened until white reaches 4.5:1, so `COLOR-CONTRAST.md` gains that rule and keeps its 4.5:1 minimum.  

5. A new text field will be added to the Poll Card.  
The value of the instructions will dynamically be created.  
The initial value is: "Voting Instruction: " in bold.  
Strings will be appended to the instructions based on the rules described below.

Rule 1:  
If the poll has start-at date/time that is in thr future,  
Append: 
`Voting opens on <date>. `  
If the poll a start-at date/time that is in the future,  
Append:
If the poll has a start_at date/time that is in the past,  
and the poll is has a closed date/time,  
Append:
`Voting opened on <date>, and closes on <date>. `  

Otherwise, append:  
`Voting has closed.`    

And a newline will be appended after the strings of Rule 1. have been appended.

Resolved (IN6): Rule 1 follows the poll's state (the empty duplicate clause is dropped):  
WAITING TO OPEN: `Voting opens on <start>.`, or `Voting opens on <start>, and closes on <end>.` when it has an end;  
OPEN with an end: `Voting opened on <start>, and closes on <end>.`, or `Voting closes on <end>.` when it has no start;  
OPEN with no end: `Voting is open.`;  
CLOSED: `Voting has closed.`  

Resolved (UA6): `<date>` is a date and time, short, in the viewer's locale and time zone, e.g. "Dec 3, 2026, 5:00 PM".  

Rule 2: 
If the poll is "By Invitation only",  
append:  
`You have been invited to vote in this poll. `     

else if the poll is, "anyone with the link", and "Private"
append:  
`This poll is open with anyone to the link. `  
else append:  
`This poll is open for anybody to vote. ` 

And a newline will be appended after the strings of Rule 2. have been appended.

Resolved (AM6): Invitation Only: `You have been invited to vote in this poll.`, and to its creator `Only the people you invite may vote in this poll.`;  
Private with Anyone With The Link: `This poll is open to anyone with the link.`;  
Public: `This poll is open for anybody to vote.`  

Rule 3:  
On phone, if the user has not voted in the Poll, or the Poll allows the user to change their vote(s),  
append:   
`Select one of the <n> choices. Then press "Cast these votes". `
On non-phone, append:  
`Select one of the <n> choices. Then click "Cast these votes". `

On all, if the user has voted, and the Poll does not allow the user to change their vote(s),  
append:   
`There are <n> choices. You have already voted. This poll doesn't allow a vote to be changed. `  

And a newline will be appended after the strings of Rule 3. have been appended.
   

Rule 4:  
On all, if the user has voted, OR the poll does allows a user to change their vote(s),  
On phone, if the user has not voted in the Poll, or the Poll allows the user to change their vote(s),  
append:   
`Select one or more of the <n> choices. Then press "Cast these votes". `
On non-phone, append:  
`Select one or more of the <n> choices. Then click "Cast these votes". `  

Resolved (IN3): the instruction names the button by its label: "Cast this vote" on a single-choice poll, "Cast these votes" on a multiple-choice one.  

Resolved (AM2): Rules 3 and 4 are one rule, chosen by choice mode and by whether the viewer may still vote:  
may vote (not voted yet, or a Dynamic-Vote poll), single-choice: `Select one of the <n> choices. Then press|click "Cast this vote".`;  
may vote, multiple-choice: `Select one or more of the <n> choices. Then press|click "Cast these votes".`;  
has voted on a Final-Vote poll, either mode: `There are <n> choices. You have already voted. This poll doesn't allow a vote to be changed.`;  
`<n>` is the poll's number of choices.  

Resolved (AM3): "press" on a touch-only device (`(pointer: coarse)` and no fine pointer), "click" otherwise, whatever the layout.  

. 
The generated instruction paragraph, will be rendered on the Voting face, above the choices,  
like the poll-notes on the front of the Maximized Poll Card.  

It will also be rendered on the Front face (with an exception described below), above the choices,  
like the poll-notes on the front of the Maximized Poll Card.  
The rule for how much of the instructions text will be displayed will follow the same logic as the poll-notes on the front of the Poll Card.  
When "read more" is clicked, the full instructions will be displayed on the same location, whether it is the Home Page, or the Maximized view.  
At the bottom of the instructions will be a "read less" link, which when clicked will collapse the instructions back to their original view.  
If the voter has voted, the instructions will not be displayed on the Front face.

Resolved (IN4): the instructions' "read more" expands them in place and "read less" collapses them;  
the notes' "read more" still opens the maximized view.  

Resolved (UA4): the instructions sit under the notes, in a box of their own with the notes' line clamp and their own read more / read less;  
read more shows only when the text overflows the clamp, measured as the notes are;  
on the voting face they sit under the title.  

Resolved (UA5): the instructions are recomposed on every render;  
the help line "You may select more than one choice." (under both action rows) is removed;  
the foot line "Multiple-choice poll · You may change your vote" stays.  

6. when a choice is added by a user for polls that allow it,  
and it doesn't pass the test to determine if it is "allowed",  
the error message will be changed from:  
"This choice uses language that isn't allowed."  
to: 
"The added choice uses language that is not permitted."

7. For a poll that allows the user to add their own choice,   
Change the placeholder text from:  
"Enter your own choice, then press ↵.'  
to: 
"You may enter your own choice, then press ↵."  

Resolved (AM4): "You may enter your own choice, then press ↵." on a touch-only device, "You may enter your own choice, then press Enter." with a keyboard.  

8. the "enter your choice" field will be have its corners rounded the same as the choice bars.  

8. Reduce the height of the bars on the voting face,  
by 4 pixels. The font size will remain the same.  

Resolved (AM8): this applies to phones only: the voting face's rows go from 52 px to 48 px, with the same font size;  
on a phone the voting face's rows are always taller than the front face's bars (see `image-3.png` and `image-4.png` beside this file);  
the wide layout is unchanged.  

9. when one or more choices have been changed by the user while viewing the Voting face,  
the "Cast Your Vote" button will be be enabled`, transitioning from the new default state of being disabled.  

Resolved (IN1): this is the voting face's Cast button ("Cast this vote" / "Cast these votes"), both its bottom and top-row copies;  
it opens disabled and is enabled once the selection differs from the one the voting face opened with, and disabled again if it returns to it;  
"Remove vote" counts as a change;  
a selection made by Requirement 2's bar click is a change, so Cast then opens enabled.  

10, When the user has not voted on a Poll yet, and one or more choices are selected:  
If the following are clicked:   
- "flip back" icon
- "back" arrow at the top of the page
- the browser's back button  
- minimize icon  
Then a "Discard choices?" dialog that will have the text:  
`You have selected choice(s). Do you want to "Cast this vote(s)?`  

There will be a "Discard vote" button and a "Cast this/these votes" button.  

This dialog will have the look of the "Discard changes" dialog, used when a changed Poll in the Poll Admin interface is being dicarded.`   

Resolved (IN5): the dialog shows whenever Cast is enabled, that is, whenever the selection differs from the recorded vote (none, before a first vote).  

Resolved (AM7): headline `Discard votes?` (one choice selected: `Discard vote?`);  
text `Your new vote has not been cast yet. Do you want to cast this vote?`, or `Your new votes have not been cast yet. Do you want to cast these votes?`;  
buttons `Discard vote` / `Discard votes`, and the ballot's own label, `Cast this vote` / `Cast these votes`, as the primary button.  

Resolved (UA8): "Discard" clears the choices and completes the action that opened the dialog;  
"Cast" submits and, on success, completes it, and if the vote is refused the dialog closes, the voting face stays and the refusal shows as today;  
Escape closes the dialog and leaves the voter on the ballot, and a click outside does nothing;  
the dialog is shared with the admin page's "Discard changes?" (`askToDiscard`, `discard-dialog-m3.css`).  

Resolved (UA9): the dialog shows for the four ways listed and for Escape on the maximized view;  
the browser's back button shows it where a history step exists (the maximized view), and leaving the page otherwise uses the browser's own "Leave site?" prompt;  
a flip the site forces (the poll goes into editing or closes) asks nothing, since it keeps the selection.  

