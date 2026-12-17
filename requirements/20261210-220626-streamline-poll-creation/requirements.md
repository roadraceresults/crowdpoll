Start a new spec for these requirements called `20261210-220626-STREAMLINE-POLL-CREATION`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

# Initial High-Level Requirements


The requirements for this feature are based on watching testers who were using CrowdPoll for the first time.  
In particular, watching them create and manage polls.

The main take-aways from these observations are:

MAIN REQUIREMENT ONE  
STARTING the process of "Creating a Poll" needs to be the 2nd priority of the platform,  
next to the process of Voting.

Every user, no matter how unfamiliar they are with using app or website, should be able to easily locate and start the process of creating a poll. Even encouraged to Create a Poll. 

A subsequent feature created the CreatePoll brandmark that appears similar to the CrowdPoll logo. 

For validation is was developed for the phone devices.  
It was positioned on the Tab Bar. This location was chosen because the previous location of the CreatePoll link was in the header, however, when in the header it looks just like the CrowdPoll logo and is easily overlooked. 
It was also added to the kebab menu that is on the Tab Bar.  
Currently, at the risk of overkill, it is also on the main Hamburger menu.   
It will remain there for now. 

This screenshot shows the CreatePoll brandmark in its accessible location on the Tab Bar and menu:
![CreatePoll accessibility](image-1.png)

This will suffice, for now, to satisfy the priority of starting the "Create a Poll" process... on a phone device.  

So the requirement is to do the same for non-phone devices and all viewport sizes.  
"The same" means the placement of the CreatePoll brandmark.  
And finally, the Create Poll button on the Admin/Manage Poll page, will be replaced with the CreatePoll brandmark. 

MAIN REQUIREMENT TWO   
The actual process of Creating a Poll, is not, in its current incarnation intuitive enough.  
It doesn't speed the user through the process efficiently and can be confusing for first-time users.  

Currently, after clicking Create A Poll, this is the first page that the user encounters:  
![First page when Creating a Poll](image-2.png)  

The idea is that the Admin/Manage Poll page in Edit-mode should guide the creator through the 6 steps of configuration.  

The 6 steps are: 
Step 1- Who
Step 2- Title
Step 3- Choices
Step 4- View
Step 5- How
Step 6- When

A Poll that has been completely "Set Up" will culminate with the user clicking/tapping "Go Live".  

It was an important part of the Admin/Manage Poll to provide "Summary Text" that describes the Poll Configuration in natural language sentences.  

The research showed that a "Summary Paragraph" was one of the best ways to communicate a configuration to a user.  
It turns out that users don't tend to read through it. A list of settings is more effective since it reads more like a checklist and is easier to scan quickly.   
Therefore, the Admin/Manage Poll page should present the Poll Configuration as a list of settings rather than a summary paragraph.

The purpose of the list of configuration settings during the setup, is to capture the state while working through the steps.  

## As a research item ##
Make proposals of the best way to provide the list of configuration settings to the user during the setup process.  
It will replace the summary paragraph that was previously used to describe the Poll Configuration.  

----------------------

Navigating through the 6 Steps is done using a Wizard-like interface.  
Some setting have defaults, so the user isn't forced to go through all the steps.  

Requirement: the Wizard should indicate which steps have been completed, which steps have defaults, and which steps still require user input.  

## Research item ##
Should the user be required to at least visit all the step pages?  
Maybe there shouldn't actually be defaults, so a Poll; can be completely configured unless a setting has been explicitly set by the user.  

------------------------------------

Here is a screenshot of the 6 Step pages with their defaults:  

Step 1:  
![alt text](image-3.png)  

Step 2:  
![alt text](image-4.png)  

Step 3:  
![alt text](image-5.png)  

Step 4:  
![alt text](image-6.png)  

Step 5:  
![alt text](image-7.png)  

Step 6:  
![alt text](image-8.png)  


Part of the testing revealed that users didn't immediately grasp the Wizard interface and how to navigate through the 6 steps.  
Perhaps something as simple as  the "Next" and "Prev" buttons being at the top.  
But the "Save" button at the bottom, so the testers clicked "Save" before moving on to the next step.  

Then, after clicking "Save",  
the user is presented with a "Next Step" to "Go Live",  
as shown in this screenshot:  
![alt text](image-9.png)  

In the case above, the Next Step is Step 1: Title and Notes,  
which is a clickable link to go directly to that step.  

So, the creator eventually naviates through all the steps,  
but only by tediously clicking "Save" after some of the steps,  
and then returning by following the "Next Step to Go Live" help link.  

What's more, since some of the Steps have defaults,  
coupled with the fact that the creator isn't required to actually visit all the steps,  
and that they don't thoughly read the "Summary Paragraph",  
the poll may "Go Live" with settings they didn't intend or understand.  

## Research Item ##
Can the actual settings on each of the 6 steps be made even more easily understood?  
Can the creator be assisted even more in choosing settings?

-------------------------

Currently, each step is kept minimal.  
Almost every setting has a (?) icon that launches a help dialog specifically describing that setting. 

MAIN REQUIREMENT THREE
Sending Invitations for an "Invitation only Poll"  

For Polls that are configured as "Invitation only" on Step 1 - Who,  
currently, the creator can enter email addresses of the intended participants,  
before "Go Live".  
The Invited addresses show as "Not sent yet"  since the Poll has not Gone Live.  

![Not Sent Emails](image-11.png)  

## Research Item ##
What are some of the best ways to handle Inviting users,  
in a way that is intuitive for the poll creator?  
How can the poll creator be kept abreast of the status of the invitations?    










## Decisions From The Requirements Report

These decisions were accepted in `requirements-report.md` on 2026-12-11.  
Where they differ from the text above, they are the requirement.  
RS2 and UA8 were accepted later the same day; UA8 was raised by the Additional Requirements below.  
Every finding of the report is resolved.  

### Starting a poll (Main Requirement One)

- **AM1 — placement on wider viewports.**  
  On the home page, at every viewport width, the CreatePoll brandmark is on the Tab Bar, and in the Tab Bar's kebab menu where that menu is shown.  
  The header's Create Poll link is removed.  
  The hamburger menu keeps its CreatePoll item.  
- **UA1 — pages without a Tab Bar.**  
  The header link is removed there too.  
  On those pages the hamburger menu carries Create Poll, and the manage page has its own brandmark.  
- **UA2 — what a tap does.**  
  Every CreatePoll brandmark starts a new poll: it opens the manage page (`/manage`, or `/admin` for an administrator) with the wizard already open at Step 1.  
  The plan decides how a tap that is abandoned leaves no stray draft poll.  
- **UA3 — the brandmark on the manage page.**  
  The Create new poll button is replaced by the same glyph and wordmark as the Tab Bar item, in the button's place, with no yellow pill behind it.  
  It is a button whose accessible name is "Create new poll", it keeps the id `createPollBtn`, and its touch target is at least 44 px.  
  Its colours keep the Required pairs of `devScripts/COLOR-CONTRAST.md` on the manage page's ground, in both schemes.  
- **UA4 — encouragement.**  
  Users are encouraged by placement and empty states only: the brandmark placements above, and the Create Poll action already offered on an empty Your Polls tab.  
  There is no pop-up, banner or email.  
- **NC1 — who may start.**  
  The rule is unchanged.  
  A guest is sent to sign in, and lands on the new-poll wizard afterwards.  
  A member without the `Create Poll` permission sees the brandmark greyed, with the reason.  

### The set-up wizard (Main Requirement Two)

- **IN1 — step numbers.**  
  "Title and Notes" is Step 2; Step 1 is Who.  
  The six steps, in order: Who, Title, Choices, View, How, When.  
- **RS1 — the settings list.**  
  One checklist replaces both the summary paragraph and the row of step circles.  
  It has six rows, one per step, each showing the step's status, its name and its current value.  
  The open step expands in place, and the card scrolls it into view.  
- **RS2 — visiting steps, defaults and statuses.**  
  The settings keep their defaults.  
  A new poll's first set-up visits every step once, in order, and Go Live appears only when all six steps are Done.  
  A step has one of four statuses: Needs input (nothing usable yet), Default (pre-set to the usual choice, not yet seen), Done (seen and valid) and Problem (seen and not valid).  
  A default no longer counts as Done before its step has been seen.  
  Where the decisions in this section say "complete", they mean Done.  
- **UA8 — the status colours.**  
  Each checklist row carries one status tag in the shape of GOV.UK's task list: the status word on a pale tint, in a darker shade of the same hue.  
  The tag is coloured, not the whole row.  
  The colours are CrowdPoll's own: Done on a pale green, Default on a pale grey, Needs input on a pale yellow, Problem on a pale red.  
  Each text and ground pair is a new token with a Light and a Dark value, and a Required row at 4.5:1 in `devScripts/COLOR-CONTRAST.md`.  
  The word in the tag carries the status, so a status is never told by colour alone.  
- **AM2 — where the list is used.**  
  The settings list replaces the summary paragraph everywhere the paragraph is shown: in the wizard and on the read view, for a poll in any state, from one builder.  
- **AM3 — which polls and pages.**  
  `/admin` and `/manage` get the same wizard.  
  The guided first pass (saved on Next, Go Live at the end) applies to a poll that has never gone live.  
  An existing poll opens with every step complete, in any order, and keeps Cancel and Save changes.  
- **RS3 — navigation.**  
  Prev and Next are at the bottom of the wizard.  
  Next is the only primary button and names its destination, e.g. "Next: Title".  
  Each Next saves the draft and keeps the wizard open.  
  Save becomes a quiet "Finish later".  
  Go Live takes Next's place when every step is complete.  
- **RS4 — wording.**  
  Every step is titled as the question it answers.  
  The usual option is labelled "Most polls use this".  
  Optional fields are marked Optional.  
  Rarely changed settings are behind "More options", and a setting hidden there still shows its value in the settings list.  
  The (?) help dialogs stay.  
- **UA5 — the read view of an unfinished poll.**  
  The 'Next step to "Go Live"' line becomes one button, "Continue set-up", that reopens the wizard at the first step that is not complete.  
  When every step is complete it offers Go Live, as now.  

### Invitations (Main Requirement Three)

- **RS5 — entering invitees.**  
  For "Only people you invite", the addresses are entered in Step 1, under that option.  
  The step says when the emails go out: when voting starts, not at Go Live.  
  Go Live names the number, e.g. "Go Live and invite 12".  
  Go Live with nobody invited asks first.  
- **RS6 — invitation status (Recommendation C: A, plus B, plus open tracking).**  
  - Counts by status are shown above the Invitees list, and on the poll's row in the list of polls.  
  - Addresses that failed come first, with Fix and Resend.  
  - A line says when waiting invitations will go out.  
  - Delivery results come from Amazon SES event publishing: Delivered, Bounced and Complaint.  
    This needs a configuration set, an event destination, a public route that receives the events, their Terraform in `infra/`, stored delivery results, and `postman/openapi.json` to follow the new route.  
  - Open tracking is added, shown as "Seen".  
    It puts a tracking pixel in every invitation email, so `privacy.html` must describe it.  
    The count is a minimum: mail providers that block or pre-load images skew it.  
  - "Opened" (the invitee followed the link) and "Voted" stay first-party and exact.  
  - Development has no SES: the plan provides a stand-in so the statuses can be tested.  

### Scope and measures

- **UA6 — success.**  
  The wizard's first step is reached in one tap from the home and manage pages, and in two from any other page, at every width.  
  A new poll cannot go live with a step that was never shown.  
  In a repeat tester session, a first-time creator goes live without help.  
  The first two are automated tests; the third is an observation recorded with the feature.  
- **UA7 — unlinked images.**  
  `image.png` and `image-10.png` are background only and add no requirement.

## Additional Requirements (2026-12-11 11:12 AM)

Regarding RS1.  
I read through:  
https://design-system.service.gov.uk/patterns/complete-multiple-tasks/  

It addresses the almost the exact scenario we are implementing.  

Most of it you have already addressed.  

I really like the idea of using the light colors for the Steps.  
![alt text](image-12.png)  

```html
<ul class="govuk-task-list">
  <li class="govuk-task-list__item govuk-task-list__item--with-link">
    <div class="govuk-task-list__name-and-hint">
      <a class="govuk-link govuk-task-list__link" href="#" aria-describedby="all-colours-1-status">
        Task A
      </a>
    </div>
    <div class="govuk-task-list__status" id="all-colours-1-status">
      <strong class="govuk-tag govuk-tag--grey">
        Grey
      </strong>
    </div>
  </li>
  <li class="govuk-task-list__item govuk-task-list__item--with-link">
    <div class="govuk-task-list__name-and-hint">
      <a class="govuk-link govuk-task-list__link" href="#" aria-describedby="all-colours-2-status">
        Task B
      </a>
    </div>
    <div class="govuk-task-list__status" id="all-colours-2-status">
      <strong class="govuk-tag govuk-tag--green">
        Green
      </strong>
    </div>
  </li>
  <li class="govuk-task-list__item govuk-task-list__item--with-link">
    <div class="govuk-task-list__name-and-hint">
      <a class="govuk-link govuk-task-list__link" href="#" aria-describedby="all-colours-3-status">
        Task C
      </a>
    </div>
    <div class="govuk-task-list__status" id="all-colours-3-status">
      <strong class="govuk-tag govuk-tag--teal">
        Teal
      </strong>
    </div>
  </li>
  <li class="govuk-task-list__item govuk-task-list__item--with-link">
    <div class="govuk-task-list__name-and-hint">
      <a class="govuk-link govuk-task-list__link" href="#" aria-describedby="all-colours-4-status">
        Task D
      </a>
    </div>
    <div class="govuk-task-list__status" id="all-colours-4-status">
      <strong class="govuk-tag govuk-tag--blue">
        Blue
      </strong>
    </div>
  </li>
  <li class="govuk-task-list__item govuk-task-list__item--with-link">
    <div class="govuk-task-list__name-and-hint">
      <a class="govuk-link govuk-task-list__link" href="#" aria-describedby="all-colours-5-status">
        Task E
      </a>
    </div>
    <div class="govuk-task-list__status" id="all-colours-5-status">
      <strong class="govuk-tag govuk-tag--purple">
        Purple
      </strong>
    </div>
  </li>
  <li class="govuk-task-list__item govuk-task-list__item--with-link">
    <div class="govuk-task-list__name-and-hint">
      <a class="govuk-link govuk-task-list__link" href="#" aria-describedby="all-colours-6-status">
        Task F
      </a>
    </div>
    <div class="govuk-task-list__status" id="all-colours-6-status">
      <strong class="govuk-tag govuk-tag--magenta">
        Magenta
      </strong>
    </div>
  </li>
  <li class="govuk-task-list__item govuk-task-list__item--with-link">
    <div class="govuk-task-list__name-and-hint">
      <a class="govuk-link govuk-task-list__link" href="#" aria-describedby="all-colours-7-status">
        Task G
      </a>
    </div>
    <div class="govuk-task-list__status" id="all-colours-7-status">
      <strong class="govuk-tag govuk-tag--orange">
        Orange
      </strong>
    </div>
  </li>
  <li class="govuk-task-list__item govuk-task-list__item--with-link">
    <div class="govuk-task-list__name-and-hint">
      <a class="govuk-link govuk-task-list__link" href="#" aria-describedby="all-colours-8-status">
        Task H
      </a>
    </div>
    <div class="govuk-task-list__status" id="all-colours-8-status">
      <strong class="govuk-tag govuk-tag--yellow">
        Yellow
      </strong>
    </div>
  </li>
</ul>
``` 
