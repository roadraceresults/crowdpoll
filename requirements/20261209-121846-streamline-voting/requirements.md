Start a new spec for these requirements called `20261209-121846-STREAMLINE-VOTING`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

# Initial High-Level Requirements


During the testing of the Crowdpoll application,  
one of the testers noted the following observations:  

```
It's looking better and better!

Some notes I had:

Still seems like there's a lot of clicks to vote on something. Especially if you're just picking one of the top choices. You have to click to see the more choices, And then you click the one you want. And then you click cast your vote. And then you click back to go back to the main page.

I think if they click on one, you should at least select it by default. I feel like the workflow you want is people just voting on lots of stuff, giving their opinion on lots of stuff. And right now, the UI really isn't optimized for that.

You also have a lot of duplicate text, like voting instructions. Having that duplicated on every single survey is just a lot.
```  

Here are some of the relevant Design principles:  
```
Make Voting easy.  
Get the user to vote on as many Polls as possible.  
Make voting even fun.  
New: Reduce unnecessary clicks and streamline the voting process.  

Give instructions on how to vote.  
New: Make voting easy to eliminate the need for instructions when possible.  
New: Guide "non-technical" users who need instructions, while offering a clean UI/UX for experienced users.  
New: Balance "giving instructions" vs "getting out of the way"

UI  
Consistent use of Brand fonts and Colors  
Easy to see controls - icons, buttons, links 
New: uncluttered and clean UI, minimizing redundant elements
``` 

Clearly, it needs to be made easier to Vote.  
And there needs to be a way to get Users to cast their votes on many polls,  
after they have arrived at the site to vote on just one poll they have been made aware of.   


Research: 
- How other polling applications streamline the voting process.
- Best practices for reducing clicks and improving user engagement.
- Methods for guiding non-technical users without cluttering the UI.
- Techniques for encouraging users to vote on multiple polls.
- Ways to minimize duplicate instructions while still providing necessary guidance.
- Strategies for creating an uncluttered and clean UI that enhances the voting experience.
- Approaches for making the voting process more intuitive and reducing cognitive load on users.
- Methods for providing feedback to users after they cast their vote to encourage further engagement.

Based on that research, the developers may choose to implement one or more of the Recommendations.  
And the developers may choose to make some changes to the recommendations and have those implemented.

## Decisions From The Requirements Report (2026-12-09 12:52 PM)

Each paragraph below is a recommendation the developer accepted in `requirements-report.md`.  

**Vote gesture (RS1, Recommendation A).**  
On a Single-Choice Poll whose vote may be changed (a Dynamic-Vote Poll), one tap or click on a visible choice bar casts the vote for that choice at once.  
The vote is cast in place: no ballot, no Cast button and no change of view.  
A snackbar then offers Undo (see UA6).  
A tap on another bar afterwards changes the vote in the same way.  
Multiple-choice and Final-Vote polls follow UA1.  

**Design rules (RS2).**  
A vote never moves the voter to another view and never needs Back.  
A reversible vote is not confirmed beforehand;  
it offers Undo afterwards.  
An irreversible vote (a Final-Vote Poll) keeps its explicit Cast.  
The card shows the tap within 0.1 s, and rolls back with the reason if the vote is refused.  
Success is measured as steps and view changes per vote (UA3), not as a click count alone.  

**First-vote hint (RS3, Recommendation A).**  
One contextual hint, "Tap a choice to vote" ("Click a choice to vote" with a mouse), is shown on the first votable card of the page.  
It is shown until the account has voted in any poll (see UA4).  
It is not shown again after that.  
The full instructions are available on request (RS5).  

**Voting deck (RS4, Recommendation B).**  
A voting deck shows one poll at a time.  
After each vote it advances by itself to the next poll.  
A Skip button moves on without voting.  
The "Next poll" button of Recommendation A is not part of this feature.  
Not yet specified, to be settled by a further `/speckit-requirements` run:  
- where the deck is opened from, and how it is left;  
- which polls it holds, and in what order;  
- how long the result stays in view before the deck advances;  
- how a multiple-choice or Final-Vote poll is voted in the deck (UA1);  
- what the deck shows when no poll is left.  

**Voting Instructions on request (RS5, Recommendation A).**  
A grid card no longer shows the Voting Instructions box.  
A (?) button on the card opens the existing floating panel with the full text.  
A sentence that changes what the visitor can do stays on the card: "Log in to vote.", a blocked voter's reason, a Final-Vote poll's "After voting you may not change your vote.", and the owner's unpublished line.  
The maximized view keeps its Voting Instructions panel.  

**Layout rules (RS6).**  
The choice bars are the card's one primary action;  
Share, Follow, Live Results and the new (?) stay icon buttons.  
A bar that casts or selects on a touch device is at least 44 CSS px high;  
when fewer bars then fit, the rest go under More choices.  
The voter's own choice is marked by a check mark as well as by colour.  

**What a bar means (RS7).**  
A visible bar always acts on its own choice, whether or not other choices are hidden.  
More choices / Show all opens the poll's full view with every choice, on its results face, and never opens a ballot;  
inside the full view on a phone it expands the list in place.  
No choice is ever pre-selected for a visitor who has not voted.  
A multiple-choice poll's bars carry square check boxes;  
a single-choice poll's bars carry none before the vote, and a check mark on the chosen one after it.  

**Feedback after a vote (RS8, Recommendation A).**  
The bars move to the new counts, also for a visitor who asks for reduced motion.  
The chosen bar takes a check mark.  
A snackbar says `You voted for "X"` and offers Undo, for 6 seconds.  
It carries no "Next poll" action, since RS4 was resolved with the voting deck.  

**Duplicate text (AM1, Recommendation A).**  
"Duplicate text" means the three sentences of the Voting Instructions: how to vote, the voting dates, and who may vote.  
All three go behind the (?) on a grid card (RS5), and remain in the maximized view.  
The lines of the card's foot ("You voted", why the poll is listed) stay.  

**Multiple-choice and Final-Vote polls (UA1).**  
Both keep "select, then Cast", but in place: a tap on a bar turns the same card to its ballot face with that choice ticked, and the Cast button is on the card.  
The ballot opens in the maximized view only when the choices do not fit the card.  
After Cast the voter is where they were, with the same feedback as a one-tap vote, without Undo on a Final-Vote poll.  
A Final-Vote card keeps "After voting you may not change your vote." in view.  

**Votes faster than the vote floor (UA2).**  
A tap is accepted at once on the card, and its request is sent when the floor has passed.  
A later tap on the same poll before it is sent replaces it.  
A refusal rolls the card back and says why.  
The server's floors do not change.  

**Success metrics (UA3).**  
Success is measured by steps per vote, checked by tests:  
- a Single-Choice Poll whose vote may be changed takes 1 tap from the grid, with no change of view;  
- any other votable poll whose choices fit the card takes 2 taps, with no change of view;  
- no vote from the grid needs Back;  
- in the voting deck, the next poll appears after a vote without a further tap (RS4);  
- a grid card shows no instruction text unless it changes what the visitor can do.  

**Coverage (UA5).**  
The feature covers every voting card of the home page's tabs, in the grid and maximized, at every width.  
The maximized view follows the same vote rules as the grid card, and keeps its instructions panel.  
The Search tab, closed polls, `/manage` and `/admin` are unchanged.  

**Undo (UA6).**  
Undo sends the state before the tap (the earlier choice, or no vote) as an ordinary vote, while the snackbar is shown.  
It uses the same route, floors and queue as any vote, so the vote history and the line graph record both the vote and its undo.  
Once the snackbar has gone, the vote is changed as any vote is: by tapping another bar, or by removing it where the card offers that.  
Undo is offered only on polls whose vote may be changed.  

**Guests (NC1, Recommendation A).**  
Login is out of scope.  
This feature changes only what a logged-in voter does.  
"Log in to vote." stays on a guest's card, and a guest's tap on a bar still leads to the login page.

## Decisions From The Requirements Report (2026-12-09 12:57 PM)

Each paragraph below is a recommendation the developer accepted in `requirements-report.md`.  

**Remembering the first vote (UA4, Recommendation B).**  
Whether the first-vote hint is shown is derived from the account: it is not shown once the account has voted in any poll.  
The page learns this from the server, as a new field on a response it already receives;  
`postman/openapi.json` follows that change.  
Nothing is stored in the browser for it, so the Cookie Use list in `privacy.html` does not change.  
A visitor may close the hint, and that is remembered only until the page is reloaded.  
A guest sees no hint: a guest's card says "Log in to vote." (NC1).  
