import { CROWDPOLL_GREEN_100_PERCENT, CROWDPOLL_GREEN_20_PERCENT } from "../brandColors.js";
import { escapeHtml } from "../html.js";

export { escapeHtml };

const PRIMARY = CROWDPOLL_GREEN_100_PERCENT;
const RULE = CROWDPOLL_GREEN_20_PERCENT;
const ON_PRIMARY = "#FFFFFF";
const HEADER_PAPER = "#FFFFFF";
const PHONE_STYLE =
  "<style>@media only screen and (max-width:600px){.cp-page{padding:0 !important;}.cp-card{border-radius:0 !important;}.cp-pad{padding-left:0 !important;padding-right:0 !important;}}</style>";
const TEXT = "#1A1C19";
const MUTED = "#5C6058";
const CODE_FONT = "'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', 'Courier New', monospace";
const CODE_COPY_LINE = "Enter this code into the CrowdPoll.vote Log In page you have open.";
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SUPPORT = "support@crowdpoll.vote";
const FOOTER = [
  `Questions? Write to ${SUPPORT}.`,
  "You received this email because someone entered this address at crowdpoll.vote."
];

export interface EmailMessage {
  subject: string;
  text: string;
  html: string;
}

interface LayoutInput {
  origin: string;
  preheader: string;
  heading: string;
  headingLine2?: string;
  paragraphs: string[];
  messageBox?: { html: string; text: string };
  action?: { label: string; url: string };
  /** A verification code, shown large directly under the heading (contracts/email.md E3). */
  code?: string;
  /** One normal-size line with a plain link, in place of a button. */
  link?: { label: string; url: string };
  /** The way in without the code: the last line, small, its address behind the label. */
  fallback?: { question: string; label: string; url: string };
  closing?: string[];
}

function paragraphHtml(text: string, color = TEXT, size = 16): string {
  return `<p style="margin:0 0 16px;font-family:${FONT};font-size:${size}px;line-height:1.5;color:${color};">${escapeHtml(text)}</p>`;
}

function policyLinksHtml(origin: string): string {
  const link = (path: string, label: string) => `<a href="${escapeHtml(origin)}${path}" style="color:${MUTED};">${label}</a>`;
  return `<p style="margin:0 0 16px;font-family:${FONT};font-size:13px;line-height:1.5;color:${MUTED};">${link("/privacy", "Privacy Policy")} · ${link("/terms", "Terms of Service")}</p>`;
}

export function layout({ origin, preheader, heading, headingLine2, paragraphs, messageBox, action, code, link, fallback, closing = [] }: LayoutInput): {
  text: string;
  html: string;
} {
  const [first, ...rest] = paragraphs;
  const lead = first === undefined ? [] : [first];
  const textParts = ["CrowdPoll", headingLine2 === undefined ? heading : `${heading}
${headingLine2}`, ...(code === undefined ? [] : [code.toUpperCase(), CODE_COPY_LINE]), ...lead, ...(messageBox ? [messageBox.text] : []), ...rest];
  if (action) textParts.push(`${action.label}:\n${action.url}`);
  if (link) textParts.push(`${link.label}:\n${link.url}`);
  const hasLink = Boolean(action || link || fallback);
  const policy = hasLink ? [`Privacy Policy: ${origin}/privacy · Terms of Service: ${origin}/terms`] : [];
  textParts.push(...closing);
  if (fallback) textParts.push(`${fallback.question} ${fallback.label}:\n${fallback.url}`);
  textParts.push([...FOOTER, ...policy].join("\n"));
  const text = `${textParts.join("\n\n")}\n`;

  const actionHtml = action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;"><tr><td style="background:${PRIMARY};border-radius:20px;">` +
      `<a href="${escapeHtml(action.url)}" style="display:inline-block;padding:10px 24px;font-family:${FONT};font-size:16px;font-weight:600;color:${ON_PRIMARY};text-decoration:none;">${escapeHtml(action.label)}</a>` +
      `</td></tr></table>` +
      `<p style="margin:0 0 16px;font-family:${FONT};font-size:13px;line-height:1.5;color:${MUTED};">Or copy this link: <span style="word-break:break-all;">${escapeHtml(action.url)}</span></p>`
    : "";

  const codeHtml =
    code === undefined
      ? ""
      : `<p style="margin:0 0 4px;font-family:${CODE_FONT};font-size:32px;font-weight:700;line-height:1.2;letter-spacing:2px;color:${TEXT};user-select:all;-webkit-user-select:all;">${escapeHtml(code.toUpperCase())}</p>` +
        paragraphHtml(CODE_COPY_LINE, MUTED, 13);
  const linkHtml = link
    ? `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:1.5;color:${TEXT};">${escapeHtml(link.label)}: ` +
      `<a href="${escapeHtml(link.url)}" style="color:${PRIMARY};word-break:break-all;">${escapeHtml(link.url)}</a></p>`
    : "";
  const fallbackHtml = fallback
    ? `<p style="margin:0 0 16px;font-family:${FONT};font-size:13px;line-height:1.5;color:${MUTED};">${escapeHtml(fallback.question)} ` +
      `<a href="${escapeHtml(fallback.url)}" style="color:${MUTED};">${escapeHtml(fallback.label)}</a></p>`
    : "";

  const html =
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(heading)}</title>` +
    PHONE_STYLE +
    `</head>` +
    `<body style="margin:0;padding:0;background:#F4F5F0;">` +
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F5F0;"><tr><td class="cp-page" align="center" style="padding:24px 12px;">` +
    `<table class="cp-card" role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:12px;overflow:hidden;">` +
    `<tr><td class="cp-pad" style="background:${HEADER_PAPER};padding:16px 24px;border-bottom:3px solid ${PRIMARY};">` +
    `<img src="${escapeHtml(origin)}/email-brand.png" width="234" height="40" alt="CrowdPoll.vote" style="display:block;border:0;">` +
    `</td></tr>` +
    `<tr><td class="cp-pad" style="padding:24px;">` +
    `<h1 style="margin:0 0 16px;font-family:${FONT};font-size:22px;line-height:1.3;color:${TEXT};">${escapeHtml(heading)}${headingLine2 === undefined ? "" : `<br>${escapeHtml(headingLine2)}`}</h1>` +
    codeHtml +
    lead.map((p) => paragraphHtml(p)).join("") +
    (messageBox
      ? `<div style="margin:0 0 16px;padding:12px 16px;background:#F1F3EC;border-radius:8px;font-family:${FONT};font-size:16px;line-height:1.5;color:${TEXT};overflow-wrap:anywhere;">${messageBox.html}</div>`
      : "") +
    rest.map((p) => paragraphHtml(p)).join("") +
    actionHtml +
    linkHtml +
    closing.map((p) => paragraphHtml(p)).join("") +
    fallbackHtml +
    `</td></tr>` +
    `<tr><td class="cp-pad" style="padding:16px 24px;border-top:1px solid ${RULE};">` +
    FOOTER.map((line) => paragraphHtml(line, MUTED, 13)).join("") +
    (hasLink ? policyLinksHtml(origin) : "") +
    `</td></tr></table></td></tr></table></body></html>`;

  return { text, html };
}

function originOf(url: string): string {
  return new URL(url).origin;
}

const NO_CODE =
  "Too many wrong codes were entered for this address, so this email has no code. Use this link instead. It works once, for 15 minutes.";

/** The code under the heading and a small link at the end; without a code, for an address at its limit, only the link. */
export function loginLinkMessage(url: string, code?: string, logoOrigin?: string): EmailMessage {
  const origin = logoOrigin ?? originOf(url);
  if (code === undefined) {
    return {
      subject: "Your CrowdPoll.vote log in link",
      ...layout({
        origin,
        preheader: "Your CrowdPoll.vote log in link is inside; it works once, for 15 minutes.",
        heading: "Log in to CrowdPoll.vote",
        paragraphs: [NO_CODE],
        link: { label: "Log in with this link", url },
        closing: ["If you did not ask to log in, you can ignore this email; nobody can log in without this link."]
      })
    };
  }
  return {
    subject: "Your CrowdPoll.vote log in code",
    ...layout({
      origin,
      preheader: "Your CrowdPoll.vote log in code is inside; it works once, for 15 minutes.",
      heading: "This is your one-time Log in Code.",
      code,
      paragraphs: ["It works once, for 15 minutes."],
      closing: ["If you did not ask to log in, you can ignore this email; nobody can log in without this code or link."],
      fallback: { question: "Can't enter the code?", label: "Log in with a link instead", url }
    })
  };
}

/** The same two layouts for an address with no account. */
export function createAccountMessage(url: string, code?: string, logoOrigin?: string): EmailMessage {
  const subject = "Finish creating your CrowdPoll.vote account";
  const origin = logoOrigin ?? originOf(url);
  const heading = "Create your CrowdPoll.vote account";
  const ignore = "If it was not you, you can ignore this email; no account is created unless you finish.";
  if (code === undefined) {
    return {
      subject,
      ...layout({
        origin,
        preheader: "Your CrowdPoll.vote link to create your account is inside; it works once, for 15 minutes.",
        heading,
        paragraphs: [NO_CODE],
        link: { label: "Create your account with this link", url },
        closing: ["Someone asked to log in to CrowdPoll with this address, but there is no account for it yet.", ignore]
      })
    };
  }
  return {
    subject,
    ...layout({
      origin,
      preheader: "Your CrowdPoll.vote code to create your account is inside; it works once, for 15 minutes.",
      heading,
      code,
      paragraphs: [
        "Someone asked to log in to CrowdPoll with this address, but there is no account for it yet. If it was you, enter this code on the log in page to create your account. It works once, for 15 minutes."
      ],
      closing: [ignore],
      fallback: { question: "Can't enter the code?", label: "Create your account with a link instead", url }
    })
  };
}

export function emailChangeVerificationMessage(url: string, logoOrigin?: string): EmailMessage {
  return {
    subject: "Confirm your new CrowdPoll email address",
    ...layout({
      origin: logoOrigin ?? originOf(url),
      preheader: "Confirm this address within 15 minutes to finish changing your CrowdPoll email.",
      heading: "Confirm your new email address",
      paragraphs: [
        "You asked to change your CrowdPoll account's email address to this one. Use the button below to confirm it. The link works once, for 15 minutes."
      ],
      action: { label: "Confirm new address", url },
      closing: ["If you did not ask for this change, you can ignore this email; your account's address stays as it is."]
    })
  };
}

export function accountDeletedMessage(origin: string): EmailMessage {
  return {
    subject: "Your CrowdPoll account was deleted",
    ...layout({
      origin,
      preheader: "Your account and the data tied to it are gone.",
      heading: "Your account was deleted",
      paragraphs: [
        "Your CrowdPoll account for this address was deleted at your request.",
        "We deleted your account, your sessions, your bookmarks and the polls you created. Your votes on other people's polls stay counted, but no longer carry your address or name.",
        "If you did not ask for this, write to privacy@crowdpoll.vote."
      ]
    })
  };
}

export function emailChangeNoticeMessage(origin: string, newEmail: string): EmailMessage {
  return {
    subject: "Your CrowdPoll email address was changed",
    ...layout({
      origin,
      preheader: "Your CrowdPoll account now uses a different email address.",
      heading: "Your email address was changed",
      paragraphs: [
        `The email address on your CrowdPoll account was changed to ${newEmail}. This address no longer receives login links.`,
        `If you did not make this change, write to ${SUPPORT} straight away.`
      ]
    })
  };
}

export function formatPollDate(date: Date, timeZone: string | null): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone ?? "UTC",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short"
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  return `${parts.weekday}, ${parts.month} ${parts.day}, ${parts.year}, ${parts.hour}:${parts.minute} ${parts.dayPeriod} ${parts.timeZoneName}`;
}

export interface InvitationInput {
  creatorName: string;
  creatorEmail: string;
  title: string;
  link: string;
  origin: string;
  anonymous: boolean;
  reminder: boolean;
  launchedAt: Date;
  endAt: Date | null;
  timeZone: string | null;
  signInAddress?: string;
  personalMessage?: { html: string; text: string };
}

export function invitationMessage(input: InvitationInput): EmailMessage {
  const { creatorName, creatorEmail, title, link, origin, anonymous, reminder, launchedAt, endAt, timeZone, signInAddress, personalMessage } = input;
  const subject = `${creatorName} invited you to a private poll on CrowdPoll: "${title}"`;
  const paragraphs = [
    `${creatorName} (${creatorEmail}) invited you to vote in their poll "${title}" on CrowdPoll.`,
    `It is an Invitation Only poll: only the people ${creatorName} invites can vote in or view it.`
  ];
  if (anonymous) paragraphs.push(`Your vote will be anonymous: ${creatorName} will not see how you voted.`);
  paragraphs.push(`Poll Started: ${formatPollDate(launchedAt, timeZone)}`);
  if (endAt) paragraphs.push(`Poll Ends: ${formatPollDate(endAt, timeZone)}`);
  const ignoreLine = reminder
    ? "If you would rather not take part, just ignore this email. This is the only reminder we will send about this poll."
    : `If you would rather not take part, just ignore this email. We will not contact you again, except for up to one reminder about this poll if ${creatorName} re-sends it, another private invitation, or where the law requires it.`;
  return {
    subject: reminder ? `Reminder: ${subject}` : subject,
    ...layout({
      origin,
      preheader: `You are invited to vote in "${title}".`,
      heading: `${reminder ? "Reminder: you" : "You"} are invited to vote in a Private Poll:`,
      headingLine2: `"${title}"`,
      paragraphs,
      messageBox: personalMessage,
      action: { label: "Open the poll", url: link },
      closing: [
        ...(signInAddress
          ? [`This button signs you in to CrowdPoll as ${signInAddress}. Do not forward this email.`]
          : []),
        ignoreLine,
        `${creatorName} gave us your address only for this poll; our Privacy Policy (${origin}/privacy#invitations) explains how we use it and how to have it removed.`
      ]
    })
  };
}
