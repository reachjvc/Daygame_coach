import type { NextRequest } from "next/server"

import { checkSignIn } from "@/src/db/authResilience"
import { hasConsent } from "@/src/db/consentRepo"
import { bookSentAt, noteBookSent } from "@/src/db/quitSignupRepo"
import { createServerSupabaseClient } from "@/src/db/supabase"
import { sendEmail } from "@/src/email/sendEmail"
import { BOOK_MAX_BYTES, bookEmail, parseBook } from "@/src/quit/bookMail"
import { fromThisSite, json, readJson } from "@/src/quit/requestRules"

/**
 * "TOOLS FOR QUITTING": EMAIL THE PERSON THEIR BOOK (his ask, 2026-12-26).
 *
 * Only to the signed-in account's own confirmed address, and only while its yes to keeping quit answers stands: the
 * book holds what they believe about their habit, which is health data. Nothing of the book is stored here.
 *
 * POST { book, again } -> { sent: true }
 *   again false: the page asks by itself, once the book exists. One book per account, ever; later asks change nothing.
 *   again true:  the person tapped "Email it to me". A second tap within AGAIN_MS sends nothing new.
 * 401 nobody signed in (or the email is not confirmed); 403 no standing yes; 503 the site cannot send email now.
 */
const AGAIN_MS = 10 * 60_000

export async function POST(request: NextRequest) {
  const refused = fromThisSite(request, BOOK_MAX_BYTES)
  if (refused) return refused

  const check = await checkSignIn(await createServerSupabaseClient())
  if (check.state === "unknown") return json({ error: "Could not reach the sign-in service. Try again shortly." }, 503)
  if (check.state === "signed-out" || !check.user.email || !check.user.email_confirmed_at) return json({ error: "Log in to get your book by email." }, 401)
  const { id, email } = check.user

  const read = await readJson(request, BOOK_MAX_BYTES)
  if ("refused" in read) return read.refused
  const body = read.body as { book?: unknown; again?: unknown } | null
  const book = parseBook(body?.book)
  if (!book || typeof body?.again !== "boolean") return json({ error: "That is not a book." }, 400)

  const now = new Date()
  const last = bookSentAt(check.user)
  if (last && (!body.again || now.getTime() - last.getTime() < AGAIN_MS)) return json({ sent: true })

  try {
    if (!(await hasConsent(id, "quit"))) return json({ error: "Saving is off for this account." }, 403)
    // The first book has one key per account, so two open pages asking at once still send one.
    const key = last ? `quit-book-${id}-${Math.floor(now.getTime() / AGAIN_MS)}` : `quit-book-${id}`
    if ((await sendEmail(bookEmail(email, book, key))) !== "sent") return json({ error: "Could not send it. Try again later." }, 503)
  } catch (error) {
    console.error("Book email:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not send it. Try again later." }, 500)
  }
  try {
    await noteBookSent(id, now)
  } catch (error) {
    // It went out: say so. The key above still stops a second one for a day.
    console.error("Book email:", error instanceof Error ? error.message : "unknown")
  }
  return json({ sent: true })
}
