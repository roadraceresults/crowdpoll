import type { Migration } from "kysely/migration";
import * as extensionsAndAuth from "./001-extensions-and-auth.js";
import * as polls from "./002-polls.js";
import * as participation from "./003-participation.js";
import * as voteHistory from "./004-vote-history.js";
import * as launchedAt from "./005-launched-at.js";
import * as userPermissions from "./006-user-permissions.js";
import * as titleLengths from "./007-title-lengths.js";
import * as emailKey from "./008-email-key.js";
import * as termsAndPrivacy from "./009-terms-and-privacy.js";
import * as invitations from "./010-invitations.js";
import * as invitationTokens from "./011-invitation-tokens.js";
import * as lineGraphTally from "./012-line-graph-tally.js";
import * as lineGraphEnabled from "./013-line-graph-enabled.js";
import * as pendingUpdate from "./014-pending-update.js";
import * as votersAddChoices from "./015-voters-add-choices.js";
import * as colorScheme from "./016-color-scheme.js";
import * as profilePicture from "./017-profile-picture.js";
import * as pollNotes from "./018-poll-notes.js";
import * as deviceEvents from "./019-device-events.js";
import * as invitationMessage from "./020-invitation-message.js";
import * as linkPreviewMessage from "./021-link-preview-message.js";
import * as adminSearchFlags from "./022-admin-search-flags.js";
import * as choicesInEnteredOrder from "./023-choices-in-entered-order.js";
import * as votesEmailIndex from "./024-votes-email-index.js";
import * as setupStepsSeen from "./025-setup-steps-seen.js";
import * as invitationDelivery from "./026-invitation-delivery.js";
import * as lineGraphOn from "./027-line-graph-on.js";
import * as setupStepsFive from "./028-setup-steps-five.js";
import * as choiceModeUnset from "./029-choice-mode-unset.js";

/** Applied in key order; add a new migration by appending the next number. */
export const migrations: Record<string, Migration> = {
  "001-extensions-and-auth": extensionsAndAuth,
  "002-polls": polls,
  "003-participation": participation,
  "004-vote-history": voteHistory,
  "005-launched-at": launchedAt,
  "006-user-permissions": userPermissions,
  "007-title-lengths": titleLengths,
  "008-email-key": emailKey,
  "009-terms-and-privacy": termsAndPrivacy,
  "010-invitations": invitations,
  "011-invitation-tokens": invitationTokens,
  "012-line-graph-tally": lineGraphTally,
  "013-line-graph-enabled": lineGraphEnabled,
  "014-pending-update": pendingUpdate,
  "015-voters-add-choices": votersAddChoices,
  "016-color-scheme": colorScheme,
  "017-profile-picture": profilePicture,
  "018-poll-notes": pollNotes,
  "019-device-events": deviceEvents,
  "020-invitation-message": invitationMessage,
  "021-link-preview-message": linkPreviewMessage,
  "022-admin-search-flags": adminSearchFlags,
  "023-choices-in-entered-order": choicesInEnteredOrder,
  "024-votes-email-index": votesEmailIndex,
  "025-setup-steps-seen": setupStepsSeen,
  "026-invitation-delivery": invitationDelivery,
  "027-line-graph-on": lineGraphOn,
  "028-setup-steps-five": setupStepsFive,
  "029-choice-mode-unset": choiceModeUnset
};
