import type { NextRequest } from "next/server"

import { addCoachingApplication } from "@/src/db/coachingApplicationsRepo"
import { COACH_BODY_MAX_BYTES, parseCoachApplication } from "@/src/quit/coachApply"
import { addressOf, fromThisSite, json, readJson } from "@/src/quit/requestRules"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * "TALK TO A COACH": A FREE 15-MINUTE-CALL APPLICATION.
 *
 * POST { name, email, quitting, why, consent: "coach-v1", hp: "" }
 *   -> { sent: true }   the same answer for a new email, an email that already applied, and a script that filled the
 *                       trap field, so nobody can test who has applied (that would also say who is quitting)
 *   -> 400 { error }    a body that is not an application (the box not ticked included)
 *   -> 429 { error }    too many from one address
 *   -> 503 { error }    the table is at its ceiling or unreachable
 *
 * No account needed. The yes (the exact words, the time) is stored with the row. He reads the rows through
 * `/api/admin/coaching` or the Supabase dashboard; nothing is emailed (no email service yet:
 * `~/.cache/daygame-research/notes-1221/earning-money.md`).
 */

/** Applications per network address per hour (people behind one router share it). */
const APPLICATIONS_PER_ADDRESS_PER_HOUR = 5

const SENT = { sent: true } as const

export async function POST(request: NextRequest) {
  const refused = fromThisSite(request, COACH_BODY_MAX_BYTES)
  if (refused) return refused
  if (!checkRateLimit(`quit-coach:${addressOf(request)}`, APPLICATIONS_PER_ADDRESS_PER_HOUR, 3_600_000).allowed) {
    return json({ error: "Too many tries from here. Please try again in an hour." }, 429)
  }

  const read = await readJson(request, COACH_BODY_MAX_BYTES)
  if ("refused" in read) return read.refused
  const parsed = parseCoachApplication(read.body)
  if (!parsed) return json({ error: "Check your name, email and answers, and tick the box." }, 400)
  if (parsed.kind === "bot") return json(SENT)

  try {
    const result = await addCoachingApplication(parsed.value)
    if (result === "full") return json({ error: "Could not take your application right now. Try again later." }, 503)
    return json(SENT)
  } catch (error) {
    console.error("Coaching application failed:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not take your application right now. Try again later." }, 503)
  }
}
