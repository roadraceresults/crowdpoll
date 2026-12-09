/**
 * The Login and Create Account cards (TWEAKS05): a lock badge above the title, the subtitle as lines with
 * "We do not store passwords." as its smaller last line. The Create Account card has a foot line leading to
 * Login, which keeps a shared poll's ?PID=. The Login card has no Create account line: under its email field
 * a hint tells newcomers that the same field creates their account (an unknown address is emailed a
 * create-account link). In oauth mode there is no email field, so no hint.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

const PROVIDERS = {
  ENV_OAUTH_GOOGLE_CLIENT_ID: "google-client",
  ENV_OAUTH_GOOGLE_CLIENT_SECRET: "google-secret"
};
const PID = "0f8fad5b-d9cb-469f-a165-70867728950e";

let page: BrowserPage | null = null;
afterEach(() => {
  page?.close();
  page = null;
});

async function login(ctx: TestContext, query = ""): Promise<BrowserPage> {
  const p = await openPage(ctx, "login.html", { url: `http://localhost/login${query}`, scripts: ["app.js", "cardShell.js", "codeEntry.js", "loginCard.js"] });
  await p.settle();
  return p;
}

async function createAccount(ctx: TestContext, query = ""): Promise<BrowserPage> {
  const p = await openPage(ctx, "create-account.html", {
    url: `http://localhost/create-account${query}`,
    scripts: ["app.js", "cardShell.js", "codeEntry.js", "createAccountCard.js"]
  });
  await p.settle();
  return p;
}

const lines = (p: BrowserPage) => [...p.document.querySelectorAll(".card-shell-subtitle-line")].map((n) => n.textContent);
const note = (p: BrowserPage) => p.document.querySelector(".card-shell-subtitle-note")?.textContent;
const foot = (p: BrowserPage) => p.document.querySelector(".card-shell-foot");
// TWEAK215: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The question, a line break, then the rest.
const NEW_HINT = "New to CrowdPoll.vote?Enter your email address and we will send you an email to create your account.";
// TWEAK219: three lines, so no space after "account,".
// TWEAK05: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
// TWEAK06: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
const NEW_HINT_BOTH = "New to CrowdPoll.vote?To Create an Account, use one of the provider buttons above.OR enter your email address and we will send you an email to create your account.";
const newHint = (p: BrowserPage) => p.document.querySelector("#login-form .login-new-hint");

function expectBadge(p: BrowserPage): void {
  const face = p.document.querySelector(".card-shell-face") as HTMLElement;
  expect(face.classList.contains("card-shell-signin")).toBe(true);
  expect(face.querySelector(".card-shell-top-row")).toBeNull();
  const row = face.querySelector(".card-shell-title-row") as HTMLElement;
  expect([...row.children].map((n) => n.tagName === "H1" ? "h1" : n.classList[n.classList.length - 1])).toEqual(["card-shell-badge", "h1", "card-shell-close"]);
  expect(row.querySelector(".card-shell-badge svg")?.getAttribute("aria-hidden")).toBe("true");
}

describe("native mode", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext();
  });
  afterAll(async () => {
    await ctx.stop();
  });

  it("the Login card has the badge, its subtitle lines and a newcomers' hint instead of a Create account line", async () => {
    page = await login(ctx);
    expectBadge(page);
    expect(lines(page)).toEqual(["We will send you a Log in email."]);
    expect(note(page)).toBe("We do not store passwords.");
    expect(foot(page)).toBeNull();
    expect(page.document.querySelector('a[href^="/create-account"]')).toBeNull();
    const hint = newHint(page);
    expect(hint?.textContent).toBe(NEW_HINT);
    // TWEAK05: the action's slot between the field and the hint.
    expect(hint?.previousElementSibling?.classList.contains("login-send")).toBe(true);
    expect(hint?.previousElementSibling?.previousElementSibling?.id).toBe("email");
    expect(hint?.previousElementSibling?.querySelector(".card-shell-action button")?.textContent).toBe("Send log in email");
    expect(page.document.querySelector(".card-shell-actions")).toBeNull();
  });

  it("Return in the email field puts the keyboard away and scrolls the outcome line into view", async () => {
    page = await login(ctx);
    const p = page;
    const scrolled: Element[] = [];
    p.window.Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    p.window.fetch = ((input: RequestInfo | URL) =>
      String(input).endsWith("/api/auth/request-login-link")
        ? Promise.resolve(new Response(JSON.stringify({ message: "Check your inbox" }), { status: 200, headers: { "Content-Type": "application/json" } }))
        : Promise.reject(new Error("unexpected " + String(input)))) as typeof p.window.fetch;
    const input = p.document.getElementById("email") as HTMLInputElement;
    input.value = "reader@example.com";
    input.dispatchEvent(new p.window.Event("input", { bubbles: true }));
    input.focus();
    expect(p.document.activeElement).toBe(input);
    p.document.getElementById("login-form")!.dispatchEvent(new p.window.Event("submit", { bubbles: true, cancelable: true }));
    expect(p.document.activeElement).not.toBe(input);
    await p.settle(100);
    const status = scrolled.at(-1) as HTMLElement | undefined;
    expect(status?.classList.contains("card-shell-status")).toBe(true);
    expect(status?.textContent).toContain("Check your inbox");
  });

  it("the Create Account card has the badge, its subtitle lines and a Log in line", async () => {
    page = await createAccount(ctx);
    expectBadge(page);
    expect(lines(page)).toEqual(["Enter your email address.", "We will create your account and email your first Log in code."]);
    expect(note(page)).toBe("We do not store passwords.");
    expect(foot(page)?.textContent).toBe("Already have an account? Log in");
    expect(foot(page)?.querySelector("a")?.getAttribute("href")).toBe("/login");
  });

  it("the Log in line keeps a shared poll's id", async () => {
    page = await createAccount(ctx, `?PID=${PID}`);
    expect(foot(page)?.querySelector("a")?.getAttribute("href")).toBe(`/login?PID=${PID}`);
  });

  it("the header offers a guest Log In only", async () => {
    page = await login(ctx);
    const header = page.document.getElementById("header-actions") as HTMLElement;
    expect([...header.querySelectorAll(".btn-header-ghost, .btn-header-primary")].map((b) => b.textContent)).toEqual(["Log in"]);
  });
});

describe("both mode", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext({ ENV_SIGNIN_METHOD: "both", ...PROVIDERS });
  });
  afterAll(async () => {
    await ctx.stop();
  });

  it("the Login card names both ways in two lines and has the newcomers' hint, no Create account line", async () => {
    page = await login(ctx);
    expectBadge(page);
    expect(lines(page)).toEqual(["Log in with a provider in one step,", "OR enter your email address and we will send you a Log in email."]);
    expect(note(page)).toBe("We do not store passwords.");
    expect(foot(page)).toBeNull();
    expect(newHint(page)?.textContent).toBe(NEW_HINT_BOTH);
    expect(newHint(page)?.querySelectorAll("br")).toHaveLength(2); // TWEAK219
    // TWEAK215
    expect(page.document.querySelector("h1")?.textContent).toBe("Log in");
    expect(page.document.querySelector(".oauth-divider")?.textContent).toBe("OR");
    // TWEAK05: under the Email address field, not in an action row at the foot.
    expect(page.document.querySelector("#login-form .login-send .card-shell-action button")?.textContent).toBe("Send log in email");
  });
});

describe("oauth mode", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext({ ENV_SIGNIN_METHOD: "oauth", ...PROVIDERS });
  });
  afterAll(async () => {
    await ctx.stop();
  });

  it("the Login card names the providers and has no Create account line", async () => {
    page = await login(ctx);
    expectBadge(page);
    expect(lines(page)).toEqual(["Log in with your Google, Apple, Microsoft or Amazon account."]);
    expect(note(page)).toBe("We do not store passwords.");
    expect(foot(page)).toBeNull();
    expect(page.document.querySelector(".login-new-hint")).toBeNull();
  });
});

// TWEAK215: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the Log in card's sheet (TWEAK215)", () => {
  it("sets OR larger, in the title font (TWEAK218), and halves the space around the Stay logged in row, twice (TWEAK224)", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/card-shell-m3.css"), "utf8");
    // TWEAK218, then the developer's own values: 1.25em, italic, weight 450, tighter line.
    expect(css).toContain(".card-shell-body .oauth-divider{ font-family:var(--crowdpoll-branding-title-font); font-size:1.25em; line-height:1.2; }");
    const or = [...css.matchAll(/\.card-shell-body \.oauth-divider \{([^}]*)\}/g)].map((m) => m[1]).join("");
    expect(or).toContain("font-size: 1.25em;");
    expect(or).toContain("line-height: .45;");
    expect(or).toContain("font-style: italic;");
    expect(or).toContain("font-weight: 450;");
    expect(css).toContain(".card-shell-body > label.checkbox:has(+ .login-terms-line){ margin-top:-6px; }");
    expect(css).toContain('.card-shell-body > label.checkbox:has(+ .login-terms-line) input[type="checkbox"]{ margin-block:2px; }');
    expect(css).toContain(".card-shell-body > label.checkbox + .login-terms-line{ margin-top:4px; }");
    const phone = readFileSync(path.join(process.cwd(), "src/public/phone-m3.css"), "utf8");
    expect(phone).toContain(".card-shell-body > label.checkbox:has(+ .login-terms-line){ min-height:34px; }");
  });

  // TWEAK01: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("draws the lines beside OR as filled bars with round ends (TWEAK01)", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/card-shell-m3.css"), "utf8");
    const rule = css.match(/\.card-shell-body \.oauth-divider::after\{([^}]*)\}/)![1];
    expect(rule).toContain("background:var(--md-sys-color-outline-variant);");
    expect(rule).toContain("border-radius:var(--md-sys-shape-corner-full);");
    expect(rule).not.toContain("border-top");
  });

  // TWEAK05: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("draws Send Log in email full width with round ends, Send again beside the boxes, and no gap above Stay logged in (TWEAK05)", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/card-shell-m3.css"), "utf8");
    const button = css.match(/\.card-shell-face #login-form \.login-send \.card-shell-action \.btn-primary\{([^}]*)\}/)![1];
    expect(button).toContain("width:100%;");
    expect(button).toContain("height:33px;");
    expect(button).toContain("border-radius:var(--md-sys-shape-corner-full);");
    const grid = css.match(/#login-form \.login-send\.has-code\{([^}]*)\}/)![1];
    expect(grid).toContain('grid-template-areas:"status status" "entry button";');
    expect(css).toContain(".card-shell-signin .card-shell-body > label.checkbox:first-child:has(+ .login-terms-line){ margin-top:-14px; }");
    // The TWEAK224 rule is a rule of its own again, not part of a broken selector.
    expect(css).not.toMatch(/\.card-shell-bo\s*\n/);
    const entry = readFileSync(path.join(process.cwd(), "src/public/code-entry-m3.css"), "utf8");
    expect(entry).toContain(".code-entry .code-entry-help{ margin:0; max-width:calc(4 * 44px + 3 * 8px); }");
  });
});

// TWEAK220: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the Log in card's subtitle weight (TWEAK220)", () => {
  it("sets the sign-in cards' subtitle at weight 400 (TWEAK226; 300 before), and a phone sets its lines at 700", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/card-shell-m3.css"), "utf8");
    expect(css).toContain(".card-viewport.card-shell-viewport .card-shell-face.card-shell-signin .card-shell-subtitle{ font-weight:400; }");
    const phone = readFileSync(path.join(process.cwd(), "src/public/phone-m3.css"), "utf8");
    // The developer's phone values: the subtitle and its lines at weight 700, in the poll labels font.
    const rule = phone.match(/\.card-shell-face \.card-shell-subtitle-note\{([^}]*)\}/)![1];
    expect(rule).toContain("font-weight:calc(700);");
    expect(rule).toContain("font-family:var(--crowdpoll-branding-poll-labels-font);");
  });
});

// TWEAK222: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the Log in card's Email address field on a phone (TWEAK222)", () => {
  it("is half as tall as the phone's other card fields, after their rule", () => {
    const phone = readFileSync(path.join(process.cwd(), "src/public/phone-m3.css"), "utf8");
    const rule = '.card-shell-body #login-form input[type="email"]{ min-height:32px; }';
    expect(phone).toContain(rule);
    expect(phone.indexOf(rule)).toBeGreaterThan(phone.indexOf("min-height:64px;"));
  });
});

// TWEAK223: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the provider buttons' height (TWEAK223)", () => {
  it("is 75% of what it was: 33px, and 42px on a phone, which still reaches 50px to tap", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/card-shell-m3.css"), "utf8");
    const button = css.slice(css.indexOf(".card-shell-body .oauth-button{")).split("}")[0]!;
    expect(button).toContain("height:33px;");
    expect(button).toContain("border-radius:16.5px;");
    const phone = readFileSync(path.join(process.cwd(), "src/public/phone-m3.css"), "utf8");
    expect(phone).toContain(".card-shell-body .oauth-button{ position:relative; height:42px; border-radius:21px; }");
    expect(phone).toContain(".card-shell-body .oauth-button::after{ content:''; position:absolute; inset:-4px 0; }");
  });
});

// TWEAK226: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the Log in card's subtitle lines (TWEAK226)", () => {
  it("are the size of the passwords line, and a phone sets both alike", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/card-shell-m3.css"), "utf8");
    expect(css).toContain(".card-shell-signin .card-shell-subtitle-line{ font-size:var(--md-sys-typescale-body-small-size); line-height:var(--md-sys-typescale-body-small-line-height); }");
    // The note's own rule, not the display:block rule it shares with the lines.
    const note = css.match(/\n\.card-shell-subtitle-note\{\s*margin-top[^}]*\}/)![0];
    expect(note).toContain("font-size:var(--md-sys-typescale-body-small-size);");
    const phone = readFileSync(path.join(process.cwd(), "src/public/phone-m3.css"), "utf8");
    expect(phone).toMatch(/\.card-shell-face \.card-shell-subtitle-line,\s*\.card-shell-face \.card-shell-subtitle-note\{/);
  });
});

// TWEAK01: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the Log in card's Email address field after a code is sent (TWEAK01)", () => {
  it("draws the label and line in green, outranking the field-error rule, and the sent status one size up", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/card-shell-m3.css"), "utf8");
    expect(css).toContain("#login-form:has(.login-send.has-code) > label:not(.checkbox){ color:var(--crowdpoll-green-100-percent); }");
    expect(css).toContain('#login-form:has(.login-send.has-code) input[type="email"],\n#login-form:has(.login-send.has-code) input[type="email"]:focus{ box-shadow:inset 0 -2px 0 var(--crowdpoll-green-100-percent); }');
    const status = css.match(/#login-form \.login-send\.has-code \.card-shell-status:not\(\.error\)\{([^}]*)\}/)![1];
    // TWEAK02: Body Large on every device.
    expect(status).toContain("font-size:var(--md-sys-typescale-body-large-size);");
    expect(status).toContain("line-height:var(--md-sys-typescale-body-large-line-height);");
  });
});
