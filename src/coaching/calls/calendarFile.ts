import { SITE_EMAIL } from "@/src/email/sendEmail"
import { BRAND } from "@/src/shared/brand"

/** A calendar event as a file every calendar app opens. A move keeps the event (`uid`) and raises `sequence`. */
export interface CalendarEvent {
  uid: string
  sequence: number
  startsAt: string
  endsAt: string
  title: string
  link: string
  cancelled?: boolean
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "")
const plain = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n")
/** The format allows 75 bytes a line; a longer one goes on after a line break and a space. */
const fold = (line: string) => line.match(/.{1,70}/gu)!.join("\r\n ")

export function calendarFile(e: CalendarEvent, now: Date): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${BRAND.name}//Coaching//EN`,
    `METHOD:${e.cancelled ? "CANCEL" : "PUBLISH"}`,
    "BEGIN:VEVENT",
    `UID:${e.uid}@${BRAND.domain}`,
    `SEQUENCE:${e.sequence}`,
    `DTSTAMP:${stamp(now.toISOString())}`,
    `DTSTART:${stamp(e.startsAt)}`,
    `DTEND:${stamp(e.endsAt)}`,
    `SUMMARY:${plain(e.title)}`,
    `LOCATION:${plain(e.link)}`,
    `DESCRIPTION:${plain(`Join: ${e.link}`)}`,
    `ORGANIZER;CN=${plain(BRAND.name)}:mailto:${SITE_EMAIL}`,
    `STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`,
    ...(e.cancelled ? [] : ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${plain(e.title)}`, "TRIGGER:-PT15M", "END:VALARM"]),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map((l) => (l ? fold(l) : l))
    .join("\r\n")
}
