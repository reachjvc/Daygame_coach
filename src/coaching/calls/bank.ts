import { addDaysToDateKey, copenhagenDay, copenhagenInstant } from "./clock"
import { DAY_MS, FOLLOW_CALLS, GRACE_DAYS, HOUR_MS, LATE_HOURS, MINUTES, NUDGE_DAYS, type CallKind } from "./rules"

/**
 * HIS BANK OF CALLS: which call is on, which one he may book next, and from when. Pure: the same rows and the same
 * clock always give the same answer.
 *
 * A call counts against the bank while it is booked, held, missed, or cancelled too late. Moved, cancelled in time
 * and given back do not count.
 */
export type CallStatus = "booked" | "used" | "moved" | "cancelled" | "returned"

export interface Call {
  id: string
  kind: CallKind
  starts_at: string
  ends_at: string
  status: CallStatus
}

export interface BankInput {
  /** The application's own state: a free call is for a new one, or for one whose free call moves or was called off. */
  applicationStatus: string
  /** When he paid, or null: not paid, or paid back. */
  paidAt: string | null
  extraCalls: number
  /** Set when the owner gave extra calls: they stay open at least until then. */
  callsUntil: string | null
  calls: readonly Call[]
  /** The length of the coaching, from his offer. */
  days: number
}

export interface NextCall {
  kind: CallKind
  minutes: number
  /** Calls counted so far; the database checks it is still so. */
  spent: number
  notBefore: Date | null
  notAfter: Date | null
}

export interface BankSeat {
  minutes: number
  /** 1 for the first call, then the week it opens in; null for an extra call. */
  week: number | null
  state: "done" | "booked" | "next" | "later"
}

export interface Bank {
  upcoming: Call | null
  /** What he may book now, or what a move of `upcoming` must keep to. Null: nothing to book. */
  next: NextCall | null
  /** Empty until he has paid. */
  seats: BankSeat[]
  left: number
  endsAt: Date | null
}

const counts = (c: Call) => c.status === "booked" || c.status === "used"
const byStart = (a: Call, b: Call) => Date.parse(a.starts_at) - Date.parse(b.starts_at)

export function upcomingCall(calls: readonly Call[], now: Date): Call | null {
  return calls.find((c) => c.status === "booked" && Date.parse(c.ends_at) > now.getTime()) ?? null
}

/** May this call still be moved or cancelled without losing it? A free call always may, until it starts. */
export function inTime(call: Pick<Call, "kind" | "starts_at">, now: Date): boolean {
  return Date.parse(call.starts_at) > moveBefore(call.kind, now).getTime()
}
export const moveBefore = (kind: CallKind, now: Date): Date => new Date(now.getTime() + (kind === "free" ? 0 : LATE_HOURS * HOUR_MS))

export function bankOf(input: BankInput, now: Date): Bank {
  const upcoming = upcomingCall(input.calls, now)
  const others = input.calls.filter((c) => c.id !== upcoming?.id)

  if (!input.paidAt) {
    const spent = others.filter((c) => c.kind === "free" && counts(c)).length
    const had = input.calls.some((c) => c.kind === "free")
    const may = spent === 0 && (input.applicationStatus === "new" || (input.applicationStatus !== "declined" && had))
    return { upcoming, next: may ? { kind: "free", minutes: MINUTES.free, spent, notBefore: null, notAfter: null } : null, seats: [], left: 0, endsAt: null }
  }

  const paid = others.filter((c) => c.kind !== "free" && counts(c)).sort(byStart)
  const all = [...paid, ...(upcoming && upcoming.kind !== "free" ? [upcoming] : [])].sort(byStart)
  const total = 1 + FOLLOW_CALLS + input.extraCalls
  const first = all.find((c) => c.kind === "first")
  const endsAt = first ? new Date(Math.max(Date.parse(first.starts_at) + (input.days + GRACE_DAYS) * DAY_MS, input.callsUntil ? Date.parse(input.callsUntil) : 0)) : null

  // The number of the call being booked (or moved): 0 is the first one, 1-3 are weeks 2-4, the rest are extras.
  const seat = paid.length
  const kind: CallKind = paid.some((c) => c.kind === "first") ? "follow" : "first"
  const over = endsAt !== null && endsAt.getTime() <= now.getTime()
  const weekStart = kind === "follow" && first && seat <= FOLLOW_CALLS ? copenhagenInstant(addDaysToDateKey(copenhagenDay(new Date(first.starts_at)), 7 * seat), 0) : null
  const next = seat < total && !over ? { kind, minutes: MINUTES[kind], spent: seat, notBefore: weekStart, notAfter: kind === "follow" ? endsAt : null } : null

  const done = paid.length
  const seats: BankSeat[] = Array.from({ length: Math.max(total, all.length) }, (_, i) => ({
    minutes: i === 0 ? MINUTES.first : MINUTES.follow,
    week: i <= FOLLOW_CALLS ? i + 1 : null,
    state: i < done ? "done" : i > done ? "later" : upcoming && upcoming.kind !== "free" ? "booked" : "next",
  }))
  return { upcoming, next, seats, left: over ? 0 : Math.max(0, total - all.length), endsAt }
}

/** When the "book your next call" email is due, or null. `last` is when one last went out. */
export function nudgeDue(input: BankInput, last: string | null, now: Date): boolean {
  const bank = bankOf(input, now)
  if (!input.paidAt || bank.upcoming || !bank.next) return false
  const since = Math.max(Date.parse(input.paidAt), ...input.calls.filter((c) => c.kind !== "free").map((c) => (counts(c) ? Date.parse(c.ends_at) : 0)))
  if (now.getTime() - since < NUDGE_DAYS * DAY_MS) return false
  return last === null || Date.parse(last) < since
}
