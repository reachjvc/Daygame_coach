/**
 * THE COACH'S EMAILS, word for word. Plain text, from the support address (src/email/sendEmail.ts).
 * The alert to him says only that someone applied: what a man quits is health data and stays on the admin page.
 */
import { SITE_EMAIL, type Email } from "@/src/email/sendEmail"
import { BRAND } from "@/src/shared/brand"

export function alertEmail(key: string): Email {
  return {
    to: SITE_EMAIL,
    subject: "New coaching application",
    text: `Someone applied for a free coaching call.\n\nOpen the list: https://${BRAND.domain}/admin/coaching`,
    key: `coach-alert-${key}`,
  }
}

export type Withdrawal = { name: string; email: string; ordered: string }

/** What he said and when: the same facts go to the buyer (his receipt) and to the coach. `at` is the time it was sent. */
export function withdrawalEmails(w: Withdrawal, at: Date): { receipt: Email; notice: Email } {
  const when = `${at.toLocaleString("en-GB", { timeZone: "Europe/Copenhagen", dateStyle: "long", timeStyle: "short" })} (Copenhagen time)`
  const facts = `Contract: 30 days of coaching\nPaid on: ${w.ordered}\nName: ${w.name}\nEmail: ${w.email}\nWithdrawal sent: ${when}`
  const key = `coach-withdraw-${at.toISOString()}`
  return {
    receipt: { to: w.email, subject: "We received your withdrawal", key: `${key}-receipt`, text: `You have withdrawn from your coaching contract.\n\n${facts}\n\nYour money comes back within 14 days, the same way you paid.\n\n${BRAND.name}` },
    notice: { to: SITE_EMAIL, subject: "Someone withdrew from coaching: pay back within 14 days", key: `${key}-notice`, text: `${facts}\n\nCheck the payment in Stripe and refund it within 14 days.` },
  }
}

/** Letters, spaces, hyphens and apostrophes: the name is echoed in an email, so it can never carry a link. */
const NAME = /^[\p{L}\p{M}' -]{1,80}$/u
const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/
const DAY = /^\d{4}-\d{2}-\d{2}$/

export function parseWithdrawal(body: unknown): Withdrawal | null {
  if (typeof body !== "object" || body === null) return null
  const b = body as Record<string, unknown>
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "")
  const w = { name: text(b.name), email: text(b.email), ordered: text(b.ordered) }
  if (!NAME.test(w.name) || w.email.length > 254 || !EMAIL.test(w.email) || !DAY.test(w.ordered)) return null
  return w
}
