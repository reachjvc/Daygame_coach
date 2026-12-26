import { instantToWallClock, wallClockToInstant } from "@/src/shared/dateUtils"

import { COACH_ZONE } from "./rules"

/** Copenhagen's calendar: his hours are kept in it, whatever clock the server or the visitor runs on. */
export const copenhagenDay = (at: Date): string => instantToWallClock(at.toISOString(), COACH_ZONE).slice(0, 10)

export const copenhagenInstant = (day: string, minuteOfDay: number): Date =>
  new Date(wallClockToInstant(`${day}T${String(Math.floor(minuteOfDay / 60)).padStart(2, "0")}:${String(minuteOfDay % 60).padStart(2, "0")}`, COACH_ZONE))

export function addDaysToDateKey(day: string, n: number): string {
  const at = new Date(`${day}T12:00:00Z`)
  at.setUTCDate(at.getUTCDate() + n)
  return at.toISOString().slice(0, 10)
}

/** 1 Monday to 7 Sunday. */
export const isoWeekday = (day: string): number => new Date(`${day}T12:00:00Z`).getUTCDay() || 7

export function isTimeZone(zone: unknown): zone is string {
  if (typeof zone !== "string" || zone.length === 0 || zone.length > 64) return false
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** "Tuesday 29 December, 18:30 (Copenhagen time)". */
export function sayWhen(iso: string, zone: string): string {
  const at = new Date(iso)
  const day = at.toLocaleDateString("en-GB", { timeZone: zone, weekday: "long", day: "numeric", month: "long" }).replace(",", "")
  const time = at.toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" })
  return `${day}, ${time} (${zone.split("/").pop()!.replaceAll("_", " ")} time)`
}
