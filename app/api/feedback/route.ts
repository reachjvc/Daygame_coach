import type { NextRequest } from "next/server"

import { optionalUserId } from "@/src/db/auth"
import { addFeedback } from "@/src/db/feedbackRepo"
import { FEEDBACK_MAX_BYTES, parseFeedback } from "@/src/feedback/note"
import { addressOf, fromThisSite, json, readJson } from "@/src/quit/requestRules"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * THE FEEDBACK FLAG'S FORM LANDS HERE (public/feedback.js). Open to signed-out visitors on purpose: most people who
 * use the quit tool have no account. What a note may hold: src/feedback/note.ts. Where he reads them: /admin/feedback.
 *
 * Answers: 200 kept; 400 not a note (nothing tapped or typed); 429 more than 5 notes in 10 minutes from one network
 * address (kept in memory only, never stored); 503 the table's ceiling is reached. The form shows the visitor a line
 * for each.
 */

const NOTES_PER_ADDRESS_PER_10_MIN = 5

export async function POST(request: NextRequest) {
  const refused = fromThisSite(request, FEEDBACK_MAX_BYTES)
  if (refused) return refused
  if (!checkRateLimit(`feedback:${addressOf(request)}`, NOTES_PER_ADDRESS_PER_10_MIN, 600_000).allowed) {
    return json({ error: "Too many notes. Try again in a few minutes." }, 429)
  }

  const read = await readJson(request, FEEDBACK_MAX_BYTES)
  if ("refused" in read) return read.refused
  const note = parseFeedback(read.body)
  if (!note) return json({ error: "Tap a kind or write a few words." }, 400)

  try {
    const kept = await addFeedback(note, await optionalUserId())
    if (kept === "full") return json({ error: "We can't take notes right now. Try again later." }, 503)
    return json({ ok: true })
  } catch (error) {
    console.error("Could not keep a feedback note:", error instanceof Error ? error.message : error)
    return json({ error: "Could not send. Try again." }, 500)
  }
}
