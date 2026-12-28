/**
 * THE WELCOME EMAIL, word for word his (round 14 and his closing thought of 2026-12-28). Never reword it without him.
 *
 * Only about quitting for now. The subject and the inbox line never say "quit": somebody else may see his phone.
 * The pictures are files in public/email/, loaded from the live site, so an email already sent needs them to stay.
 */
import type { Email } from "@/src/email/sendEmail"
import { BRAND } from "@/src/shared/brand"

const SITE = `https://${BRAND.domain}`
const QUIT_TOOLS = `${SITE}/quit`

const SUBJECT = `Welcome to ${BRAND.name}`
const INBOX_LINE = "Tools I built because I needed them myself, and where to start."

const BEFORE_BUTTON = [
  "Hi,",
  `I’m Jonas, the founder of ${BRAND.name}.`,
  `I created ${BRAND.name} to get myself unstuck in life. I wanted to quit my addictions. I spent years fighting myself to quit weed and nicotine, and willpower alone got me nowhere.`,
  "Whatever vice, bad habit or addiction you have, I’ve come to believe the way out is awareness and a change in consciousness. The quit tools help you understand yourself.",
]
const BUTTON = "Open the quit tools"
const CLOSING_TITLE = "A closing thought."
const CLOSING =
  "If you’re going to change, you have to find out something about yourself. You can’t change an action you don’t understand. What thoughts and feelings come up when you think about quitting, or just before giving in? You can always change your thought, and from thoughts flow emotions, and through emotions, actions."
const REPLY =
  "I personally read all emails, and I would love for you to hit reply and tell me your story, or anything else that feels real to you."
const SIGN_OFF = "Much love,"
const NAME = "Jonas Vindahl Christensen"
const ROLE = `Founder, ${BRAND.name}`
const WHY_YOU = `You got this because you made an account at ${BRAND.domain}.`

const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const p = (inner: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;">${inner}</p>`

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${SUBJECT}</title>
</head>
<body style="margin:0;padding:0;background:#f6f7f9;${FONT};color:#1b1a19;">
<div style="display:none;max-height:0;overflow:hidden;">${INBOX_LINE}${"&#8199;&#847; ".repeat(60)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td align="center" style="padding:16px 8px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border-radius:12px;">
<tr><td style="padding:20px;">
<img src="${SITE}/email/welcome-phones.jpg" width="560" alt="Three phones: pick what you want to quit, your map, and Craving now" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:8px;margin:0 0 20px;">
${BEFORE_BUTTON.map(p).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;"><tr><td style="background:#c2491a;border-radius:10px;">
<a href="${QUIT_TOOLS}" style="display:inline-block;padding:14px 22px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;">${BUTTON}</a>
</td></tr></table>
${p(`<b>${CLOSING_TITLE}</b> ${CLOSING}`)}
${p(REPLY)}
${p(SIGN_OFF)}
<img src="${SITE}/email/signature.png" width="220" alt="Jonas’s signature" style="display:block;width:220px;height:auto;border:0;margin:0 0 16px;">
${p(`${NAME}<br>${ROLE}`)}
<p style="margin:0;font-size:13px;line-height:1.5;color:#6a645e;">${WHY_YOU}</p>
</td></tr></table>
</td></tr></table>
</body>
</html>`

/** For mail programs that show no pictures, and for spam filters, which distrust an email without it. */
const TEXT = [
  ...BEFORE_BUTTON,
  `${BUTTON}: ${QUIT_TOOLS}`,
  `${CLOSING_TITLE} ${CLOSING}`,
  REPLY,
  `${SIGN_OFF}\n${NAME}\n${ROLE}`,
  WHY_YOU,
].join("\n\n")

export function welcomeEmail(to: string, userId: string): Email {
  return {
    to,
    subject: SUBJECT,
    text: TEXT,
    html: HTML,
    key: `welcome-${userId}`,
    from: { name: "Jonas", address: `jonas@${BRAND.domain}` },
  }
}
