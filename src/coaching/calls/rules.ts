/**
 * THE RULES OF HIS CALLS, in one place (his answers, 2026-12-26): "He has a "bank" of calls, and he books the first one
 * immediately"; "available every day from 11 am to 20 pm cph time"; "a 50 min call to start, 3x30min in week 2,3,4".
 */
export const COACH_ZONE = "Europe/Copenhagen"

/** Open every day, whole hours, Copenhagen time, unless he blocks an hour (/admin/coaching/calendar). */
export const OPEN_FROM = 11
export const OPEN_TO = 20
export const OPEN_HOURS: readonly number[] = Array.from({ length: OPEN_TO - OPEN_FROM }, (_, i) => OPEN_FROM + i)

export const STEP_MINUTES = 30
export const BREAK_MINUTES = 15
export const MAX_CALLS_A_DAY = 4
/** The first day on offer, counted from today: on the 28th he can book from the 31st (his ask, 2026-12-28). */
export const FIRST_DAY = 3
/** From the first day a call can be on, this many days are on offer. */
export const DAYS_SHOWN = 14

/** Moving or cancelling a paid call is free until this long before it; after that the call is used. */
export const LATE_HOURS = 12

export type CallKind = "free" | "first" | "follow"
export const MINUTES: Record<CallKind, number> = { free: 15, first: 50, follow: 30 }

/** The bank: the first call, then one in each of weeks 2, 3 and 4. All of them can be booked ahead (his ask, 2026-12-28). */
export const FOLLOW_CALLS = 3
/** Unused calls end this long after his days are over. */
export const GRACE_DAYS = 14

/** Calls left and nothing booked for this long: one friendly email. */
export const NUDGE_DAYS = 5

export const MINUTE_MS = 60_000
export const HOUR_MS = 60 * MINUTE_MS
export const DAY_MS = 24 * HOUR_MS
