"use server"

import { coachingAccess } from "@/src/coaching/access"
import { book, cancel } from "@/src/coaching/calls/callService"
import type { CallAnswer, CallAsk } from "@/src/coaching/calls/view"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/** His own taps. Reachable by a direct POST: who he is, what he may book and every time is checked again on the server. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/** Each change sends emails, so an account gets this many an hour. */
const CHANGES_PER_HOUR = 12

async function guarded(run: (userId: string, ready: Awaited<ReturnType<typeof coachingAccess>>["ready"]) => Promise<CallAnswer>): Promise<CallAnswer> {
  const { userId, ready } = await coachingAccess()
  if (!userId) throw new Error("Not allowed")
  if (!checkRateLimit(`coaching-calls:${userId}`, CHANGES_PER_HOUR, 3_600_000).allowed) return { ok: false, problem: "tooMany", view: null }
  try {
    return await run(userId, ready)
  } catch (error) {
    console.error("Coaching call change failed:", error instanceof Error ? error.message : "unknown")
    return { ok: false, problem: "failed", view: null }
  }
}

export async function bookMyCall({ seat, startsAt, timeZone, moves }: CallAsk): Promise<CallAnswer> {
  if (!Number.isInteger(seat) || typeof startsAt !== "string" || !(moves === null || UUID.test(String(moves)))) throw new Error("Not a booking")
  return guarded((userId, ready) => book(userId, ready, { seat, startsAt, timeZone: String(timeZone), moves }))
}

export async function cancelMyCall(id: string): Promise<CallAnswer> {
  if (!UUID.test(String(id))) throw new Error("Not a call")
  return guarded((userId, ready) => cancel(userId, ready, id))
}
