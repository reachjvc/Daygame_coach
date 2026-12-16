/**
 * PROCRASTINATION EXPLORATION: THE RULES, WITH NO CLOCK AND NO NETWORK.
 *
 * The owner (2026-12-16): "I want to have the option to mark whenever i want to
 * stop working, and input a reason. once i have input a reason, i want to be
 * able to click that one again, and it should tally another mark ... It should
 * draw from the time feature the current on going task".
 *
 * A mark is one tap: a reason, when, and the Time Log task that was running.
 * The reasons on screen are the marks grouped by wording (`reasonKey`), so
 * "Phone", "phone" and "phone." count as one reason.
 */

import { normalizePhrase } from "@/src/shared/textMatch"

/** Longest reason, as the database holds it. */
export const REASON_MAX = 200

export interface ProcrastinationMark {
  id: string
  reason: string
  /** ISO time the server saved it */
  markedAt: string
  /** The Time Log task running when it was saved; null when none was */
  task: { entryId: string; description: string; project: string | null } | null
}

/** One reason as the screen shows it: its wording, how often, the latest time. */
export interface ReasonTally {
  key: string
  /** The wording of its most recent mark */
  reason: string
  total: number
  today: number
  lastAt: string
}

/** The grouping key: "Phone", " phone " and "phone." are one reason. */
export function reasonKey(reason: string): string {
  return normalizePhrase(reason)
}

/**
 * A reason as it is stored: spaces collapsed, control characters (which the
 * database refuses or nobody types) gone. An error sentence when nothing is left
 * or it is too long.
 */
export function cleanReason(raw: unknown): { reason: string } | { error: string } {
  if (typeof raw !== "string") return { error: "Write a reason" }
  // eslint-disable-next-line no-control-regex
  const reason = raw.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim()
  if (!reason || !reasonKey(reason)) return { error: "Write a reason" }
  if (reason.length > REASON_MAX) return { error: `Keep it under ${REASON_MAX} characters` }
  return { reason }
}

/** The calendar day of `iso` in `timeZone`, as "2026-12-16". */
export function dayIn(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso))
}

/**
 * Every reason with its counts, most used first; a tie goes to the one used
 * most recently. "Today" is the calendar day of `now` in `timeZone`.
 */
export function tallyReasons(marks: readonly ProcrastinationMark[], now: Date, timeZone: string): ReasonTally[] {
  const today = dayIn(now.toISOString(), timeZone)
  const byKey = new Map<string, ReasonTally>()
  for (const mark of marks) {
    const key = reasonKey(mark.reason)
    const isToday = dayIn(mark.markedAt, timeZone) === today
    const seen = byKey.get(key)
    if (!seen) {
      byKey.set(key, { key, reason: mark.reason, total: 1, today: isToday ? 1 : 0, lastAt: mark.markedAt })
      continue
    }
    seen.total += 1
    if (isToday) seen.today += 1
    if (mark.markedAt > seen.lastAt) {
      seen.lastAt = mark.markedAt
      seen.reason = mark.reason
    }
  }
  return [...byKey.values()].sort((a, b) => b.total - a.total || b.lastAt.localeCompare(a.lastAt))
}

/** Newest first. */
export function newestFirst<T extends ProcrastinationMark>(marks: readonly T[]): T[] {
  return [...marks].sort((a, b) => b.markedAt.localeCompare(a.markedAt) || a.id.localeCompare(b.id))
}
