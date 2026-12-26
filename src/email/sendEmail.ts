import "server-only"

import { BRAND } from "@/src/shared/brand"

/**
 * THE ONE WAY THE SITE SENDS AN EMAIL OF ITS OWN (sign-in emails are Supabase's): Resend's web address, plain text
 * (with an HTML version beside it when the caller gives one), from the support address, replies to it.
 *
 * "off" when RESEND_API_KEY is not set: the caller says so, never pretends. An error message never holds the address
 * or the text. `key` is the same for the same email, so a double tap sends one (Resend remembers it for a day).
 */

/** The support address: every email comes from it, and a reply goes to it (it reaches his inbox). */
export const SITE_EMAIL = `support@${BRAND.domain}`

const RESEND = "https://api.resend.com/emails"
const WAIT_MS = 8000

export type Email = { to: string; subject: string; text: string; html?: string; key: string }

/** Can this server send email at all? For pages that must not promise one. */
export const emailIsOn = (): boolean => !!process.env.RESEND_API_KEY

export async function sendEmail(email: Email): Promise<"sent" | "off" | "failed"> {
  const secret = process.env.RESEND_API_KEY
  if (!secret) return "off"
  try {
    const answer = await fetch(RESEND, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json", "idempotency-key": email.key },
      body: JSON.stringify({
        from: `${BRAND.name} <${SITE_EMAIL}>`,
        to: [email.to],
        reply_to: SITE_EMAIL,
        subject: email.subject,
        text: email.text,
        ...(email.html ? { html: email.html } : {}),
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
