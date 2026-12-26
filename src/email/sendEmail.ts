import "server-only"

import { BRAND } from "@/src/shared/brand"

/**
 * THE ONE WAY THE SITE SENDS AN EMAIL OF ITS OWN (sign-in emails are Supabase's): Resend's web address, plain text
 * (with an HTML version beside it when the caller gives one), from the support address, replies to it. The welcome
 * email alone comes from him by name (`from`).
 *
 * "off" when RESEND is not set: the caller says so, never pretends. An error message never holds the address
 * or the text. `key` is the same for the same email, so a double tap sends one (Resend remembers it for a day).
 */

/** The support address: an email comes from it unless it names another, and a reply goes to it (it reaches his inbox). */
export const SITE_EMAIL = `support@${BRAND.domain}`

const RESEND = "https://api.resend.com/emails"
const WAIT_MS = 8000

export type Email = {
  to: string
  subject: string
  text: string
  key: string
  html?: string
  /** Small text files sent along (a calendar event). */
  files?: { name: string; type: string; text: string }[]
  /** Another sender on this site's domain; replies go there too. */
  from?: { name: string; address: `${string}@${typeof BRAND.domain}` }
}

/** Can this server send email at all? For pages that must not promise one. */
export const emailIsOn = (): boolean => !!process.env.RESEND

export async function sendEmail(email: Email): Promise<"sent" | "off" | "failed"> {
  const secret = process.env.RESEND
  if (!secret) return "off"
  const from = email.from ?? { name: BRAND.name, address: SITE_EMAIL }
  try {
    const answer = await fetch(RESEND, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json", "idempotency-key": email.key },
      body: JSON.stringify({
        from: `${from.name} <${from.address}>`,
        to: [email.to],
        reply_to: from.address,
        subject: email.subject,
        text: email.text,
        ...(email.html ? { html: email.html } : {}),
        ...(email.files && { attachments: email.files.map((f) => ({ filename: f.name, content_type: f.type, content: Buffer.from(f.text).toString("base64") })) }),
      }),
      signal: AbortSignal.timeout(WAIT_MS),
    })
    if (answer.ok) return "sent"
    // The same key with other words: the first email with this key already went out.
    if (answer.status === 409 && (await answer.text()).includes("invalid_idempotent_request")) return "sent"
    console.error(`Email not sent: Resend answered ${answer.status}`)
  } catch (error) {
    console.error("Email not sent:", error instanceof Error ? error.name : "unknown")
  }
  return "failed"
}
