import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  accountDeletedMessage,
  createAccountMessage,
  emailChangeNoticeMessage,
  emailChangeVerificationMessage,
  layout,
  loginLinkMessage
} from "../src/email/templates.js";

const before = JSON.parse(
  readFileSync(new URL("./fixtures/email-messages-before-heading-line-2.json", import.meta.url), "utf8")
) as Record<string, { subject: string; text: string; html: string }>;

const url = "https://crowdpoll.vote/api/auth/verify?token=abc&bind=def";

describe("layout() headingLine2", () => {
  it("writes the second line after a <br> inside the heading, both escaped", () => {
    const { html } = layout({
      origin: "https://crowdpoll.vote",
      preheader: "p",
      heading: "You & me:",
      headingLine2: '"<b>Title</b>"',
      paragraphs: ["Body"]
    });
    expect(html).toContain("You &amp; me:<br>&quot;&lt;b&gt;Title&lt;/b&gt;&quot;</h1>");
  });

  it("puts the second line on its own line directly after the heading in the text part", () => {
    const { text } = layout({
      origin: "https://crowdpoll.vote",
      preheader: "p",
      heading: "Heading:",
      headingLine2: '"Title"',
      paragraphs: ["Body"]
    });
    expect(text.startsWith('CrowdPoll\n\nHeading:\n"Title"\n\nBody\n\n')).toBe(true);
  });

  // TWEAK191/TWEAK193: the saved messages carry the brand header and the phone layout since; the rest is as before.
  // LOGIN-VERIFICATION-CODE: the log in and create-account emails changed on purpose (E1, E2) and left the fixture.
  it("leaves every other message exactly as it was before the change", () => {
    const now = {
      emailChangeVerification: emailChangeVerificationMessage(url),
      accountDeleted: accountDeletedMessage("https://crowdpoll.vote"),
      emailChangeNotice: emailChangeNoticeMessage("https://crowdpoll.vote", "new@example.com")
    };
    expect(Object.keys(now).sort()).toEqual(Object.keys(before).sort());
    for (const [name, message] of Object.entries(now)) {
      expect(message, name).toEqual(before[name]);
    }
  });
});

// TWEAK193: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("layout() on a phone", () => {
  // TWEAK195: no padding at the card's sides.
  it("lets the card take the whole width, square, with no padding at its sides", () => {
    const { html } = layout({ origin: "https://crowdpoll.vote", preheader: "p", heading: "H", paragraphs: ["B"] });
    expect(html).toContain(
      "</title><style>@media only screen and (max-width:600px){.cp-page{padding:0 !important;}.cp-card{border-radius:0 !important;}.cp-pad{padding-left:0 !important;padding-right:0 !important;}}</style></head>"
    );
    expect(html).toContain('<td class="cp-page" align="center" style="padding:24px 12px;">');
    expect(html).toContain('<table class="cp-card" role="presentation" width="600"');
    expect(html.match(/<td class="cp-pad" /g)).toHaveLength(3);
  });
});

// TWEAK191: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("layout() header brand", () => {
  it("shows the site header's brand, hosted, at 234 × 40 on white over the site's green, with its alt text", () => {
    const { html } = layout({ origin: "https://crowdpoll.vote", preheader: "p", heading: "H", paragraphs: ["B"] });
    expect(html).toContain(
      '<img src="https://crowdpoll.vote/email-brand.png" width="234" height="40" alt="CrowdPoll.vote" style="display:block;border:0;">'
    );
    expect(html).toContain('<tr><td class="cp-pad" style="background:#FFFFFF;padding:16px 24px;border-bottom:3px solid #');
    expect(html).not.toContain("email-logo.png");
  });
});

describe("layout() messageBox", () => {
  const base = {
    origin: "https://crowdpoll.vote",
    preheader: "p",
    heading: "Heading:",
    paragraphs: ["First", "Second & more"]
  };

  it("draws the box's html unescaped in one div between the first and second paragraphs", () => {
    const { html } = layout({ ...base, messageBox: { html: "Hi <strong>all</strong><br>&lt;b&gt;", text: "Hi all\n<b>" } });
    const first = html.indexOf(">First</p>");
    const box = html.indexOf("<div style=");
    const second = html.indexOf(">Second &amp; more</p>");
    expect(first).toBeGreaterThan(0);
    expect(box).toBeGreaterThan(first);
    expect(second).toBeGreaterThan(box);
    const div = html.slice(box, html.indexOf("</div>", box) + 6);
    expect(div).toContain("border-radius:8px");
    expect(div).toContain("overflow-wrap:anywhere");
    expect(div).toContain(">Hi <strong>all</strong><br>&lt;b&gt;</div>");
    expect(html.match(/<div /g)).toHaveLength(1);
  });

  it("puts the box's text as its own paragraph after the first", () => {
    const { text } = layout({ ...base, messageBox: { html: "x", text: "Hi all\n<b>" } });
    expect(text).toContain("\n\nFirst\n\nHi all\n<b>\n\nSecond & more\n\n");
  });

  it("leaves the output unchanged without a box", () => {
    expect(layout({ ...base, messageBox: undefined })).toEqual(layout(base));
    expect(layout(base).html).not.toContain("<div");
  });
});

// LOGIN-VERIFICATION-CODE: contracts/email.md E1–E3.
describe("the log in and create-account emails carry a code (E1–E3)", () => {
  // TWEAK02: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Generated in lower case, shown in upper.
  const CODE = "k7m9";
  const SHOWN = "K7M9";
  const login = loginLinkMessage(url, CODE);
  const create = createAccountMessage(url, CODE);

  it("E1: subject, preheader, heading, paragraph, link line and closing", () => {
    expect(login.subject).toBe("Your CrowdPoll.vote log in code");
    expect(login.html).toContain(">Your CrowdPoll.vote log in code is inside; it works once, for 15 minutes.</span>");
    expect(login.html).toContain(">Log in to CrowdPoll.vote</h1>");
    expect(login.html).toContain(">Enter this code on the log in page. It works once, for 15 minutes.</p>");
    expect(login.html).toContain(
      `Or log in with this link: <a href="https://crowdpoll.vote/api/auth/verify?token=abc&amp;bind=def"`
    );
    expect(login.html).toContain(
      ">If you did not ask to log in, you can ignore this email; nobody can log in without this code or link.</p>" // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. No contractions (TWEAK74).
    );
  });

  it("E2: subject, preheader, heading, paragraph and link line", () => {
    expect(create.subject).toBe("Finish creating your CrowdPoll.vote account");
    expect(create.html).toContain(">Your CrowdPoll.vote code to create your account is inside; it works once, for 15 minutes.</span>");
    expect(create.html).toContain(">Create your CrowdPoll.vote account</h1>");
    expect(create.html).toContain("enter this code on the log in page to create your account. It works once, for 15 minutes.</p>");
    expect(create.html).toContain(`Or create your account with this link: <a href="https://crowdpoll.vote/api/auth/verify`);
    expect(create.html).toContain("no account is created unless you finish.</p>");
  });

  it("puts the code, large and selectable as one word, directly under the heading, then the copy line", () => {
    for (const message of [login, create]) {
      const afterHeading = message.html.slice(message.html.indexOf("</h1>") + 5);
      expect(afterHeading.startsWith("<p style=")).toBe(true);
      const codeBlock = afterHeading.slice(0, afterHeading.indexOf("</p>") + 4);
      expect(codeBlock).toContain(`>${SHOWN}</p>`);
      expect(message.html).not.toContain(CODE);
      expect(message.text).not.toContain(CODE);
      expect(codeBlock).toContain("font-size:32px");
      expect(codeBlock).toContain("font-weight:700");
      expect(codeBlock).toContain("letter-spacing:");
      expect(codeBlock).toContain("user-select:all");
      expect(codeBlock).toContain("monospace");
      expect(afterHeading.slice(codeBlock.length)).toMatch(/^<p [^>]*>Copy this code into the CrowdPoll\.vote log in page\.<\/p>/);
    }
  });

  it("has no button, but keeps the footer's Privacy Policy and Terms links", () => {
    for (const message of [login, create]) {
      expect(message.html).not.toContain("border-radius:20px");
      expect(message.html).not.toContain("Or copy this link:");
      expect(message.html).toContain('<a href="https://crowdpoll.vote/privacy"');
      expect(message.html).toContain('<a href="https://crowdpoll.vote/terms"');
      expect(message.text).toContain("Privacy Policy: https://crowdpoll.vote/privacy · Terms of Service: https://crowdpoll.vote/terms");
    }
  });

  it("keeps the code out of the subject and the preheader", () => {
    for (const message of [login, create]) {
      expect(message.subject.toUpperCase()).not.toContain(SHOWN);
      const preheader = /<span style="display:none;[^"]*">([^<]*)<\/span>/.exec(message.html)![1]!;
      expect(preheader.toUpperCase()).not.toContain(SHOWN);
      expect(message.html.match(new RegExp(SHOWN, "g"))).toHaveLength(1);
    }
  });

  it("orders the plain text: CrowdPoll, heading, code, copy line, paragraph, link line, closing, footer (E3)", () => {
    expect(login.text).toBe(
      [
        "CrowdPoll",
        "Log in to CrowdPoll.vote",
        SHOWN,
        "Copy this code into the CrowdPoll.vote log in page.",
        "Enter this code on the log in page. It works once, for 15 minutes.",
        `Or log in with this link:\n${url}`,
        "If you did not ask to log in, you can ignore this email; nobody can log in without this code or link.",
        [
          "Questions? Write to support@crowdpoll.vote.",
          "You received this email because someone entered this address at crowdpoll.vote.",
          "Privacy Policy: https://crowdpoll.vote/privacy · Terms of Service: https://crowdpoll.vote/terms"
        ].join("\n")
      ].join("\n\n") + "\n"
    );
    expect(create.text.indexOf(SHOWN)).toBeLessThan(create.text.indexOf("Someone asked"));
    expect(create.text).toContain(`Or create your account with this link:\n${url}`);
  });

  it("loads the brand from the logo origin when given", () => {
    expect(loginLinkMessage(url, CODE, "https://assets.example").html).toContain('src="https://assets.example/email-brand.png"');
  });
});
