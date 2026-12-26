/**
 * THE EMAILS ABOUT CALLS, word for word. Plain text, in his own time zone. The owner's copies never say who: a name
 * next to "coaching" is health data, and it stays on the admin page.
 */
import { SITE_EMAIL, type Email } from "@/src/email/sendEmail"
import { BRAND } from "@/src/shared/brand"
import { ROUTES } from "@/src/shared/routes"

import { calendarFile } from "./calendarFile"
import { sayWhen } from "./clock"
import { COACH_ZONE, LATE_HOURS, type CallKind } from "./rules"

export interface MailCall {
  id: string
  kind: CallKind
  starts_at: string
  ends_at: string
  time_zone: string
  calendar_uid: string
  calendar_sequence: number
}

const BOOK = `https://${BRAND.domain}${ROUTES.coachingCall}`
const CALENDAR = `https://${BRAND.domain}${ROUTES.coachingCalendar}`
const TITLE = "Coaching call"

const file = (c: MailCall, link: string, now: Date, cancelled = false) => [
  {
    name: "call.ics",
    type: "text/calendar; charset=utf-8",
    text: calendarFile({ uid: c.calendar_uid, sequence: c.calendar_sequence + (cancelled ? 1 : 0), startsAt: c.starts_at, endsAt: c.ends_at, title: TITLE, link, cancelled }, now),
  },
]

const moveLine = (kind: CallKind) =>
  kind === "free" ? `Can't make it? Move or cancel here: ${BOOK}` : `Can't make it? Move or cancel up to ${LATE_HOURS} hours before: ${BOOK}`

/** To him and to the owner, when a call is booked or moved. */
export function bookedEmails(to: string, c: MailCall, link: string, moved: boolean, now: Date): Email[] {
  const files = file(c, link, now)
  const verb = moved ? "moved" : "booked"
  return [
    {
      to,
      subject: `Your call is ${verb}: ${sayWhen(c.starts_at, c.time_zone)}`,
      text: `Your call is ${verb}.\n\n${sayWhen(c.starts_at, c.time_zone)}\nJoin here: ${link}\n\nThe attached file puts it in your calendar.\n\n${moveLine(c.kind)}\n\nTalk soon.\n${BRAND.name}`,
      key: `call-${c.id}-booked`,
      files,
    },
    {
      to: SITE_EMAIL,
      subject: `Call ${verb}: ${sayWhen(c.starts_at, COACH_ZONE)}`,
      text: `A ${c.kind === "free" ? "free" : "paid"} call is ${verb}.\n\n${sayWhen(c.starts_at, COACH_ZONE)}\n${link}\n\nWho it is with: ${CALENDAR}`,
      key: `call-${c.id}-booked-owner`,
      files,
    },
  ]
}

/** When a call is off. `by` decides who hears what; `used`: he was too late, so it counts. */
export function cancelledEmails(to: string, c: MailCall, link: string, by: "him" | "coach", used: boolean, now: Date): Email[] {
  const files = file(c, link, now, true)
  const why =
    by === "coach"
      ? `I have to cancel our call on ${sayWhen(c.starts_at, c.time_zone)}. Sorry about that.\n\nPick a new time here: ${BOOK}`
      : used
        ? `Your call on ${sayWhen(c.starts_at, c.time_zone)} is cancelled. It was less than ${LATE_HOURS} hours before, so it counts as used.`
        : `Your call on ${sayWhen(c.starts_at, c.time_zone)} is cancelled.\n\nPick a new time here: ${BOOK}`
  const his: Email = { to, subject: "Your call is cancelled", text: `${why}\n\n${BRAND.name}`, key: `call-${c.id}-cancelled`, files }
  const owners: Email = {
    to: SITE_EMAIL,
    subject: `Call cancelled: ${sayWhen(c.starts_at, COACH_ZONE)}`,
    text: `The call on ${sayWhen(c.starts_at, COACH_ZONE)} is cancelled.${used ? " He was late, so it counts as used. You can give it back." : ""}\n\n${CALENDAR}`,
    key: `call-${c.id}-cancelled-owner`,
    files,
  }
  return [his, owners]
}

/** The coaching stopped (money sent back, or a no): the call is off and there is nothing new to book. */
export function closedEmails(to: string, c: MailCall, link: string, now: Date): Email[] {
  return cancelledEmails(to, c, link, "him", false, now).map((e) =>
    e.to === SITE_EMAIL ? e : { ...e, text: `Your call on ${sayWhen(c.starts_at, c.time_zone)} is cancelled.\n\n${BRAND.name}` },
  )
}

export function reminderEmail(to: string, c: MailCall, link: string, which: "day" | "soon"): Email {
  return {
    to,
    subject: `${which === "day" ? "Our call is coming up" : "Our call is soon"}: ${sayWhen(c.starts_at, c.time_zone)}`,
    text: `${sayWhen(c.starts_at, c.time_zone)}\nJoin here: ${link}\n\n${which === "day" ? `${moveLine(c.kind)}\n\n` : ""}Talk soon.\n${BRAND.name}`,
    key: `call-${c.id}-${which}`,
  }
}

export function nudgeEmail(to: string, name: string, left: number, key: string): Email {
  return {
    to,
    subject: "Time for your next call",
    text: `Hi ${name.split(" ")[0]},\n\nYou have ${left === 1 ? "1 call" : `${left} calls`} left and none booked. Pick a time that suits you:\n${BOOK}\n\n${BRAND.name}`,
    key: `call-nudge-${key}`,
  }
}
