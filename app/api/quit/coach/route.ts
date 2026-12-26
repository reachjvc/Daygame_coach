import type { NextRequest } from "next/server"

import { checkSignIn } from "@/src/db/authResilience"
import { addCoachingApplication } from "@/src/db/coachingApplicationsRepo"
import { createServerSupabaseClient } from "@/src/db/supabase"
import { bookingOpen } from "@/src/coaching/calls/callService"
import { sendEmail } from "@/src/email/sendEmail"
import { COACH_BODY_MAX_BYTES, parseCoachApplication } from "@/src/quit/coachApply"
import { alertEmail } from "@/src/quit/coachMail"
import { addressOf, fromThisSite, json, readJson } from "@/src/quit/requestRules"
import { ROUTES } from "@/src/shared/routes"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * "TALK TO A COACH": A FREE 15-MINUTE-CALL APPLICATION.
 *
 * ONLY FROM AN ACCOUNT WITH A CONFIRMED EMAIL. Sign-in on this site needs a confirmed email, and the email stored is
 * the account's, read here, never one the browser sends. So nobody can apply in someone else's name, and a script
 * needs a real inbox for every application: that is the bot check. One open application per account (the table).
 *
 * GET -> { email: string | null }   the email the call would be booked on; null when nobody is signed in (or the
 *                                    email is not confirmed): the page then offers a free account first
 *
 * POST { name, quitting, why, adult: true, consent: "coach-v1", hp: "" }
 *   -> { sent: true, book: address | null }   for a new application, for an account that already has an open one, and for a script that
 *                       filled the trap field, so a script learns nothing
 *   -> 401 { error }    nobody signed in with a confirmed email
 *   -> 400 { error }    a body that is not an application (a box not ticked included)
 *   -> 429 { error }    too many from one address
 *   -> 503 { error }    the table is at its ceiling, or the account or the table could not be read
 *
 * The yes (the exact words, the time) and the 18+ tick are stored with the row. A new row emails
 * him that someone applied (never what or who: health data); he reads the rows on /admin/coaching.
 */

/** Applications per network address per hour (people behind one router share it). */
const APPLICATIONS_PER_ADDRESS_PER_HOUR = 5

/** `book`: where he picks a time for the call, or null while booking is closed (then he is emailed). */
const sent = async () => json({ sent: true, book: (await bookingOpen()) ? ROUTES.coachingCall : null })
const TRY_LATER = "Could not take your application right now. Try again later."

type Who = { kind: "applicant"; userId: string; email: string } | { kind: "nobody" } | { kind: "unknown" }

/** The signed-in account with a confirmed email, nobody, or "unknown" when Supabase could not be asked. */
async function applicant(): Promise<Who> {
  const check = await checkSignIn(await createServerSupabaseClient())
  if (check.state === "unknown") return { kind: "unknown" }
  if (check.state === "signed-out") return { kind: "nobody" }
  const { id, email, email_confirmed_at: confirmed } = check.user
  if (!email || !confirmed) return { kind: "nobody" }
  return { kind: "applicant", userId: id, email }
}

export async function GET() {
  const who = await applicant()
  if (who.kind === "unknown") return json({ error: TRY_LATER }, 503)
  return json({ email: who.kind === "applicant" ? who.email : null })
}

export async function POST(request: NextRequest) {
  const refused = fromThisSite(request, COACH_BODY_MAX_BYTES)
  if (refused) return refused
  if (!checkRateLimit(`quit-coach:${addressOf(request)}`, APPLICATIONS_PER_ADDRESS_PER_HOUR, 3_600_000).allowed) {
    return json({ error: "Too many tries from here. Please try again in an hour." }, 429)
  }

  const read = await readJson(request, COACH_BODY_MAX_BYTES)
  if ("refused" in read) return read.refused
  const parsed = parseCoachApplication(read.body)
  if (!parsed) return json({ error: "Check your name and answers, and tick the boxes." }, 400)
  if (parsed.kind === "bot") return sent()

  try {
    const who = await applicant()
    if (who.kind === "unknown") return json({ error: TRY_LATER }, 503)
    if (who.kind === "nobody") return json({ error: "Log in to your free account first." }, 401)
    const result = await addCoachingApplication({ userId: who.userId, email: who.email }, parsed.value)
    if (result === "full") return json({ error: TRY_LATER }, 503)
    // The row is saved first: an alert that fails never costs him the application (sendEmail does not throw).
    if (result === "saved") await sendEmail(alertEmail(`${who.userId}-${Date.now()}`))
    return sent()
  } catch (error) {
    console.error("Coaching application failed:", error instanceof Error ? error.message : "unknown")
    return json({ error: TRY_LATER }, 503)
  }
}
