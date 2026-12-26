import { calendarFile } from "@/src/coaching/calls/calendarFile"
import { bookedCallOf } from "@/src/coaching/calls/callService"
import { optionalUserId } from "@/src/db/auth"

/**
 * GET -> his booked call as a calendar file | 401 not signed in | 404 nothing booked.
 * Only the call of the account that asks; there is no id to guess.
 */
export async function GET() {
  const userId = await optionalUserId()
  if (!userId) return new Response("Log in first", { status: 401 })
  const booked = await bookedCallOf(userId)
  if (!booked) return new Response("Nothing booked", { status: 404 })
  return new Response(
    calendarFile(
      { uid: booked.call.calendar_uid, sequence: booked.call.calendar_sequence, startsAt: booked.call.starts_at, endsAt: booked.call.ends_at, title: "Coaching call", link: booked.link },
      new Date(),
    ),
    { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'attachment; filename="call.ics"', "cache-control": "private, no-store" } },
  )
}
