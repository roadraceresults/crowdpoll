# UI Contract: Memorable Log In Codes

Changes to `specs/20261206-110940-LOGIN-VERIFICATION-CODE/contracts/ui.md`. Strings are exact.

- **C1** Code entry filter: capitals `A–Z` and `2–9` are kept; `0`, `1`, spaces, dashes and symbols are dropped; at most four.
- **C2** Help text: "Enter the code from the email here. Capitals don't matter."
- **C3** New `close()` on the entry: empties the boxes and makes the input read-only without focusing it (`is-closed` on the
  element; the boxes drawn like busy ones, no hourglass). `clear()` opens it again.
- **C4** Status after sending, on both cards: "Check your email Inbox for a 4-character code. Come back to this page
  and enter it here."
- **C5** On `code-used-up` or `address-limited` from a check, on both cards: `close()`, the server's message under the boxes,
  and the focus on **Send again**. `wrong-code` and `code-expired` are handled as today.
- **C6** When a send answers with `notice`, on both cards: any code entry is removed, the status shows the notice in the error
  style, and the button reads **Send again**. Editing the address restores the first label and clears the notice, as it does
  when the boxes show.
- **C7** Sending again after C5 or C6 with a normal answer shows open, empty boxes and the status of C4.
- **C8** Confirm sign-in page, after "It was requested on …": a paragraph "Still have the log in page open? You can go back
  to it and type the code from the email instead."
- **C9** Log in card. The button reads "Send one-time Login Code". `<names>` lists the providers in `oauthProviders`, in its
  order: "Google", "Google or Amazon", "Google, Apple or Amazon".
  - With providers and email: subtitle "Log in with <names> in one step," / "OR enter your email address and we will send you
    a one-time Login Code."; hint "New to CrowdPoll.vote?" / "Log in with <names> above," / "OR request a one-time Login
    Code. An account will be created for you."
  - Email only: subtitle "We will send you a one-time Login Code."; hint "New to CrowdPoll.vote?" / "Request a one-time Login
    Code. An account will be created for you."

The status of C4 may wrap onto several lines at the card's narrowest width; the boxes and **Send again** must stay fully
visible (quickstart §3). No new colours.
