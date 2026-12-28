import { addDaysToDateKey, copenhagenDay, copenhagenInstant, isoWeekday } from "./clock"
import { BREAK_MINUTES, DAYS_SHOWN, FIRST_DAY, MAX_CALLS_A_DAY, MINUTE_MS, OPEN_FROM, OPEN_TO, STEP_MINUTES } from "./rules"

/** The hours he blocked. A date's own answer beats the weekly one. */
export interface Hours {
  weekly: readonly { weekday: number; hour: number }[]
  days: readonly { day: string; hour: number; off: boolean }[]
}

export interface Busy {
  id: string
  starts_at: string
  busy_until: string
}

export const hourKey = (dayOrWeekday: string | number, hour: number) => `${dayOrWeekday}|${hour}`

/** Is this hour blocked? Built once, asked often. */
export function blockedBy(hours: Hours): (day: string, hour: number) => boolean {
  const weekly = new Set(hours.weekly.map((w) => hourKey(w.weekday, w.hour)))
  const days = new Map(hours.days.map((d) => [hourKey(d.day, d.hour), d.off]))
  return (day, hour) => days.get(hourKey(day, hour)) ?? weekly.has(hourKey(isoWeekday(day), hour))
}

interface Ask {
  now: Date
  minutes: number
  notBefore: Date | null
  notAfter: Date | null
  hours: Hours
  /** Booked calls, without the one being moved. */
  busy: readonly Busy[]
}

/** Every start time on offer, as instants, earliest first. `notBefore` opens its whole Copenhagen day. */
export function freeSlots({ now, minutes, notBefore, notAfter, hours, busy }: Ask): string[] {
  const soonest = addDaysToDateKey(copenhagenDay(now), FIRST_DAY)
  const opens = notBefore ? copenhagenDay(notBefore) : soonest
  const firstDay = opens > soonest ? opens : soonest
  const lastDay = addDaysToDateKey(firstDay, DAYS_SHOWN - 1)
  const to = notAfter?.getTime() ?? Infinity
  const blocked = blockedBy(hours)
  const taken = busy.map((b) => [Date.parse(b.starts_at), Date.parse(b.busy_until)] as const)
  const perDay = new Map<string, number>()
  for (const b of busy) {
    const day = copenhagenDay(new Date(b.starts_at))
    perDay.set(day, (perDay.get(day) ?? 0) + 1)
  }

  const out: string[] = []
  for (let day = firstDay; day <= lastDay; day = addDaysToDateKey(day, 1)) {
    if ((perDay.get(day) ?? 0) >= MAX_CALLS_A_DAY) continue
    for (let m = OPEN_FROM * 60; m + minutes <= OPEN_TO * 60; m += STEP_MINUTES) {
      const start = copenhagenInstant(day, m).getTime()
      if (start > to) continue
      const firstHour = Math.floor(m / 60)
      const lastHour = Math.floor((m + minutes - 1) / 60)
      if (blocked(day, firstHour) || blocked(day, lastHour)) continue
      const busyUntil = start + (minutes + BREAK_MINUTES) * MINUTE_MS
      if (taken.some(([s, e]) => start < e && s < busyUntil)) continue
      out.push(new Date(start).toISOString())
    }
  }
  return out
}
