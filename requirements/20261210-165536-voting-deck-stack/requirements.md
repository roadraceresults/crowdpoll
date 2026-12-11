Start a new spec for these requirements called `20261210-165536-VOTING-DECK-STACK`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

# Initial High-Level Requirements

This feature is a further enhancement to make voting easier,  
that was started with spec:  
`requirements\20261209-121846-streamline-voting`  

The main requirement is to refactor the Voting Deck.  
The deck is a way to encourage users to easily vote on polls, one after the other.  

After the user clicks "Keep Voting" on a poll card,  
the current Desk mode that shows a Poll with the buttons "Skip" and "Full View" will be replaced  
with a deck view that mimics the very rough mockup in this image:  
![alt text](image-2.png)  

It will be up to 4 cards stacked, with the top card being the active one for voting.  

After voting, the current panel that shows what was voted or removed will be shown for 4 seconds,   
then the top card will be removed using an animation that last 2 seconds,  
where it spins clockwise and shrinks until it disappears at 2 seconds. 

The card underneath it then becomes the top card.  
If there is now a 4 card available, it will be added to the bottom of the stack.     

Just enough of the cqards under the top card will be shown so that the first line of the title is visible, with just a few pixels of the bottom of the first line covered.  

CLicking the top of one of the cards under the top card,  
will discard the top card by an animation that lasts 1 second,  
that "flips" it to the left, and shrinks until it disappears.  

After the last available poll has been voted on or discarded,   
the user will be navigated back to the tab that was current before the voting deck was opened.  
Currently, there is a message saying that there are no more Polls available with a "Back" button.  
That will no longer be used.  

Rules for the size of the cards in the deck:   
Card width:
1. When the Grid is shown in a single column,  
the Card Deck polls will have a width that is 50px less than the width of the Poll Cards in the grid.
This includes phone view 480px and less, as well as phone 481-640px.  
2. when the Grid has 2 or more columns,  
the Card Deck polls will have a width that is equal to the width of the Poll Cards in the grid.

Card height: 
For all devices, all viewport sizes,  
The top card will be rendered with a full height that allows all bars top be shown.  

The cards under the top card will have a height that is  max( 400px, height of the top card)  
No part of the under-cards need to be rendered except the first line of the title.     
    

Minor requirement: when mouseove on one of the bars, the tooltop of:  
View Detail icon  
![alt text](image.png)   
still shows "Show poll details"   
There should be a tolltip by the cursor on a bar that reads: "<verb> to vote" 


Minor requirement: remove the Voting Instruyctions icon  
![alt text](image-1.png)  
from the header of a poll card.  
If some way to access the voting instructions is still needed, it will be added later.  



## Additional Requirements (2026-12-10 5:57 PM)

```
BC3. The advance is slower and animated: 4 s then a 2 s animation, where today the next poll shows after 3 s (contracts C28, C29, C34).
``` 
This was an error in the requirements.  
Make the Advance time and the Animation duration constants that can be easily adjusted.  
Intially set to
- Advance time: 3 s
- Animation duration: 2 s

## Decisions From The Requirements Report (2026-12-10 5:57 PM)

Each paragraph below is a recommendation the developer accepted in `requirements-report.md`.  
Where a paragraph differs from the Initial High-Level Requirements above, the paragraph is the rule.  
The "4 seconds" of the initial requirements is the Advance time of the Additional Requirements, initially 3 s.  

**Top card height (IN1, Recommendation A).**  
The text wins over the mockup: the top card lists every choice, as today's deck card does.  
It has no "Show all N choices" button.  

**Under-card height (IN2, Developer Resolution D).**  
The under-cards have a height of min(400 px, height of the top card).  
This replaces "max( 400px, height of the top card)".  

**Clicking an under-card (AM1, Developer Resolution C).**  
Clicking an under-card discards the top card and brings the clicked card to the top.  
It does not discard any other card: the cards that were between the two stay in the stack, in their order, under the new top card.  

**After a vote is removed (AM2, Recommendation).**  
Only a cast vote sends the top card away.  
After a removal, or after `Undo`, the card stays until the voter votes again or discards it.  
The removal's message is still shown for the Advance time.  

**Tooltip over a bar (AM3, Recommendation A).**  
On every card whose bars take a vote (grid, deck and maximized), a pointer over a bar hides the "Show Poll Details" hint.  
The "<verb> to vote" tooltip is shown by the cursor instead (wording: UA6).  

**The Voting Instructions icon (AM4, Developer Resolution B).**  
The voting-help-icon is a ballot box and a ? in a speech bubble: the two drawings of the image are one icon.  
It is removed from the header of a poll card, on both faces of the card.  

**Stack geometry (UA1, Recommendation).**  
Each under-card is shifted right by 16 px from the card above it, and up by the height of its visible strip.  
The strip is the card header's top padding plus one title line less 4 px, so the first line of the title is visible except for its bottom 4 px (specification analysis, finding I1).  
The top card is at the left of the stack, and the stack as a whole is centred under the tab bar.  
With two or more columns the shifts extend into the space beside the card.  
An under-card shows the card's header colour and the first line of its title, ending in an ellipsis when the title is longer;  
it has no header buttons.  

**The top card's header and the last card (UA2, Recommendation B).**  
The top card shows the Show Poll Details button, which opens the poll's full view;  
leaving that view returns to the deck on the same poll, as `Full view` does today.  
The top card also shows Share and Follow, as in the mockup.  
The last card, which has no card under it, is left by Back or Escape.  

**Holding the advance (UA3, Developer Resolution C).**  
The Advance time is the constant of the Additional Requirements, initially 3 s.  
Pointer or key activity on the top card restarts the Advance time, as today.  
An open panel of the card holds it until the panel closes.  
`Undo` cancels it;  
a changed vote restarts it.  
A click on an under-card during the Advance time moves on at once.  
A card that is spinning or flipping takes no input.  

**Reduced motion (UA4, Recommendation).**  
Under `prefers-reduced-motion: reduce` a leaving card fades out in 200 ms, with no spin, flip or shrink.  
The Advance time is unchanged.  

**Tooltip wording (UA6, Recommendation).**  
The tooltip is the bar's `title`, so the browser shows it by the cursor.  
It reads "Click to vote" on a bar a click votes for;  
"Click to remove your vote" on the voter's own choice of a tap poll;  
"Click to select" on a ballot-face choice.  
It is unchanged (label and percentage) wherever the viewer may not vote.  
The bar's accessible name is not changed.  

**The instructions float (UA7, Recommendation).**  
Only the header icon is removed.  
The instructions float, its opening by itself on an owner's unpublished poll, and the poll-notes float stay as they are.  
The first-vote hint is unchanged, and the full instructions remain in the maximized view.  

## Decisions From The Requirements Report (2026-12-10 6:01 PM)

Each paragraph below is a recommendation the developer accepted in `requirements-report.md`.  

**Reaching an under-card (UA5, Recommendation).**  
Each under-card's visible strip is a button named "Skip to: title", with the poll's title in place of "title".  
The buttons are in tab order after the top card.  
A button's touch target is the whole strip: the full card width, and the strip's own height (one title line less 4 px).  
When a card leaves, focus moves to the new top card.  

**Timing constants (UA8, Recommendation).**  
`votingDeck.js` has three named constants at its top, each changed in one place:  
- Advance time: 3 s;  
- Spin duration: 2 s (the "Animation duration" of the Additional Requirements);  
- Flip duration: 1 s.  

The CSS animations take their durations from the same values.  
Wherever the initial requirements say 4 seconds, the Advance time is meant.  
