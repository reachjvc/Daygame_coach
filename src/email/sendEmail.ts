import "server-only"

import { BRAND } from "@/src/shared/brand"

/**
 * THE ONE WAY THE SITE SENDS AN EMAIL OF ITS OWN (sign-in emails are Supabase's): Resend's web address, plain text,
 * from the support address, replies to it.
 *
 * "off" when RESEND_API_KEY is not set: the caller says so, never pretends. An error message never holds the address
 * or the text. `key` is the same for the same email, so a double tap sends one (Resend remembers it for a day).
 */

/** The support address: every email comes from it, and a reply goes to it (it reaches his inbox). */
export const SITE_EMAIL = `support@${BRAND.domain}`

const RESEND = "https://api.resend.com/emails"
const WAIT_MS = 8000

/** `files`: small text files sent along (a calendar event). */
export type Email = { to: string; subject: string; text: string; key: string; files?: { name: string; type: string; text: string }[] }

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
        ...(email.files && { attachments: email.files.map((f) => ({ filename: f.name, content_type: f.type, content: Buffer.from(f.text).toString("base64") })) }),
      }),
      signal: AbortSignal.timeout(WAIT_MS),
    })
    if (answer.ok) return "sent"
    console.error(`Email not sent: Resend answered ${answer.status}`)
  } catch (error) {
    console.error("Email not sent:", error instanceof Error ? error.name : "unknown")
  }
  return "failed"
}
