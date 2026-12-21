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

describe("layout() on a phone", () => {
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
  const CODE = "k7m9";
  const SHOWN = "K7M9";
  const login = loginLinkMessage(url, CODE);
  const create = createAccountMessage(url, CODE);
  const lastBodyLine = (html: string) => {
    const beforeFooter = html.slice(0, html.indexOf("Questions?"));
    const body = beforeFooter.slice(0, beforeFooter.lastIndexOf("</td></tr><tr>"));
    return body.slice(body.lastIndexOf("<p "));
  };

  it("E2: subject, preheader, heading, paragraph, closing and the link as the last line", () => {
    expect(login.subject).toBe("Your CrowdPoll.vote log in code");
    expect(login.html).toContain(">Your CrowdPoll.vote log in code is inside; it works once, for 15 minutes.</span>");
    expect(login.html).toContain(">This is your one-time Log in Code.</h1>");
    expect(login.html).toContain(">It works once, for 15 minutes.</p>");
    expect(lastBodyLine(login.html)).toMatch(
      /^<p style="[^"]*font-size:13px;[^"]*">Can&#39;t enter the code\? <a href="https:\/\/crowdpoll\.vote\/api\/auth\/verify\?token=abc&amp;bind=def"[^>]*>Log in with a link instead<\/a><\/p>$/
    );
    expect(login.html).toContain(
      ">If you did not ask to log in, you can ignore this email; nobody can log in without this code or link.</p>"
    );
  });

  it("E3: subject, preheader, heading, paragraph, closing and the link as the last line", () => {
    expect(create.subject).toBe("Finish creating your CrowdPoll.vote account");
    expect(create.html).toContain(">Your CrowdPoll.vote code to create your account is inside; it works once, for 15 minutes.</span>");
    expect(create.html).toContain(">Create your CrowdPoll.vote account</h1>");
    expect(create.html).toContain("enter this code on the log in page to create your account. It works once, for 15 minutes.</p>");
    expect(lastBodyLine(create.html)).toMatch(/>Can&#39;t enter the code\? <a href="[^"]+"[^>]*>Create your account with a link instead<\/a><\/p>$/);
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
      expect(codeBlock).toContain("letter-spacing:2px");
      expect(codeBlock).toContain("user-select:all");
      expect(codeBlock).toContain("monospace");
      expect(afterHeading.slice(codeBlock.length)).toMatch(/^<p [^>]*>Enter this code into the CrowdPoll\.vote Log In page you have open\.<\/p>/);
    }
  });

  it("shows no link address in the formatted part", () => {
    for (const message of [login, create]) expect(message.html.replace(/<[^>]*>/g, " ")).not.toContain("/api/auth/verify");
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

  it("orders the plain text: CrowdPoll, heading, code, copy line, paragraph, closing, link line, footer", () => {
    expect(login.text).toBe(
      [
        "CrowdPoll",
        "This is your one-time Log in Code.",
        SHOWN,
        "Enter this code into the CrowdPoll.vote Log In page you have open.",
        "It works once, for 15 minutes.",
        "If you did not ask to log in, you can ignore this email; nobody can log in without this code or link.",
        `Can't enter the code? Log in with a link instead:\n${url}`,
        [
          "Questions? Write to support@crowdpoll.vote.",
          "You received this email because someone entered this address at crowdpoll.vote.",
          "Privacy Policy: https://crowdpoll.vote/privacy · Terms of Service: https://crowdpoll.vote/terms"
        ].join("\n")
      ].join("\n\n") + "\n"
    );
    expect(create.text.indexOf(SHOWN)).toBeLessThan(create.text.indexOf("Someone asked"));
    expect(create.text).toContain(`Can't enter the code? Create your account with a link instead:\n${url}\n\nQuestions?`);
  });

  it("loads the brand from the logo origin when given", () => {
    expect(loginLinkMessage(url, CODE, "https://assets.example").html).toContain('src="https://assets.example/email-brand.png"');
  });
});

describe("the emails without a code, for an address at its limit (E4, E5)", () => {
  const login = loginLinkMessage(url);
  const create = createAccountMessage(url);
  const EXPLANATION =
    "Too many wrong codes were entered for this address, so this email has no code. Use this link instead. It works once, for 15 minutes.";
  const FOOTER_START = "Questions? Write to support@crowdpoll.vote.";

  it("E4: names the link in the subject and preview, and shows it at normal size", () => {
    expect(login.subject).toBe("Your CrowdPoll.vote log in link");
    expect(login.html).toContain(">Your CrowdPoll.vote log in link is inside; it works once, for 15 minutes.</span>");
    expect(login.text).toContain(
      [
        "CrowdPoll",
        "Log in to CrowdPoll.vote",
        EXPLANATION,
        `Log in with this link:\n${url}`,
        "If you did not ask to log in, you can ignore this email; nobody can log in without this link.",
        FOOTER_START
      ].join("\n\n")
    );
    expect(login.html).toMatch(/font-size:16px[^>]*>Log in with this link: <a href="[^"]+"[^>]*>https:\/\/crowdpoll\.vote\/api\/auth\/verify/);
  });

  it("E5: keeps its subject, and says who asked in the closing", () => {
    expect(create.subject).toBe("Finish creating your CrowdPoll.vote account");
    expect(create.html).toContain(">Your CrowdPoll.vote link to create your account is inside; it works once, for 15 minutes.</span>");
    expect(create.text).toContain(
      [
        "CrowdPoll",
        "Create your CrowdPoll.vote account",
        EXPLANATION,
        `Create your account with this link:\n${url}`,
        "Someone asked to log in to CrowdPoll with this address, but there is no account for it yet.",
        "If it was not you, you can ignore this email; no account is created unless you finish.",
        FOOTER_START
      ].join("\n\n")
    );
  });

  it("have no code block, code line or fallback line, and keep the policy links", () => {
    for (const message of [login, create]) {
      expect(message.html).not.toContain("user-select");
      expect(message.text).not.toContain("Enter this code");
      expect(message.text).not.toContain("Can't enter the code?");
      expect(message.text).toContain("Privacy Policy: https://crowdpoll.vote/privacy");
    }
  });
});
