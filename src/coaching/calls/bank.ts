import { addDaysToDateKey, copenhagenDay, copenhagenInstant } from "./clock"
import { DAY_MS, FOLLOW_CALLS, GRACE_DAYS, HOUR_MS, LATE_HOURS, MINUTES, NUDGE_DAYS, type CallKind } from "./rules"

/**
 * HIS BANK OF CALLS: one seat per call, which seats he may book now, and from when. Pure: the same rows and the same
 * clock always give the same answer.
 *
 * Every call sits in a seat: 0 the free call, 1 the first one, 2-4 the calls of weeks 2-4, 5 and up the extra ones. Once
 * the first call has a time, all the others can be booked ahead, in any order. A seat is taken while its call is booked,
 * held, missed, or cancelled too late. Moved, cancelled in time and given back free it.
 */
export type CallStatus = "booked" | "used" | "moved" | "cancelled" | "returned"

export const FREE_SEAT = 0
export const FIRST_SEAT = 1
const LAST_WEEK = FIRST_SEAT + FOLLOW_CALLS

export interface Call {
  id: string
  kind: CallKind
  seat: number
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

export interface BankSeat {
  seat: number
  kind: CallKind
  minutes: number
  /** The week it opens in, 1 for the first call; null for the free call and an extra one. */
  week: number | null
  /** later: it cannot be booked now (the first call has no time yet, or his days are over). */
  state: "done" | "booked" | "open" | "later"
  call: Call | null
  /** What a booking, or a move of `call`, must keep to. */
  notBefore: Date | null
  notAfter: Date | null
}

export interface Bank {
  /** Before he has paid: the free call, or nothing. After: every call he paid for. */
  seats: BankSeat[]
  /** Paid calls without a time. */
  left: number
  /** The day unused calls end, or null while the first call has no time. */
  endsAt: Date | null
}

const counts = (c: Call) => c.status === "booked" || c.status === "used"
const isOn = (c: Call, now: Date) => c.status === "booked" && Date.parse(c.ends_at) > now.getTime()

/** Is there a call on, or one to book? */
export const isLive = (bank: Bank): boolean => bank.seats.some((s) => s.state === "booked" || s.state === "open")

/** May this call still be moved or cancelled without losing it? A free call always may, until it starts. */
export function inTime(call: Pick<Call, "kind" | "starts_at">, now: Date): boolean {
  return Date.parse(call.starts_at) > moveBefore(call.kind, now).getTime()
}
export const moveBefore = (kind: CallKind, now: Date): Date => new Date(now.getTime() + (kind === "free" ? 0 : LATE_HOURS * HOUR_MS))

export function bankOf(input: BankInput, now: Date): Bank {
  const free = freeSeat(input, now)
  if (!input.paidAt) return { seats: free ? [free] : [], left: 0, endsAt: null }

  const taken = new Map(input.calls.filter((c) => c.kind !== "free" && counts(c)).map((c) => [c.seat, c]))
  const first = taken.get(FIRST_SEAT)
  const endsAt = first ? new Date(Math.max(Date.parse(first.starts_at) + (input.days + GRACE_DAYS) * DAY_MS, input.callsUntil ? Date.parse(input.callsUntil) : 0)) : null
  const over = endsAt !== null && endsAt.getTime() <= now.getTime()
  const booked = [...taken.values()].filter((c) => c.seat !== FIRST_SEAT && isOn(c, now)).map((c) => Date.parse(c.starts_at))
  // The first call stays the first one, also when it moves after the others were booked.
  const beforeTheOthers = booked.length > 0 ? new Date(Math.min(...booked) - 1) : null

  const last = Math.max(LAST_WEEK + input.extraCalls, ...taken.keys())
  const seats = Array.from({ length: last }, (_, i): BankSeat => {
    const seat = FIRST_SEAT + i
    const call = taken.get(seat) ?? null
    const kind: CallKind = seat === FIRST_SEAT ? "first" : "follow"
    const week = seat <= LAST_WEEK ? seat : null
    const waits = over || (kind === "follow" && !first)
    return {
      seat,
      kind,
      minutes: MINUTES[kind],
      week,
      state: call ? (isOn(call, now) ? "booked" : "done") : waits ? "later" : "open",
      call,
      notBefore: kind === "follow" && week && first ? copenhagenInstant(addDaysToDateKey(copenhagenDay(new Date(first.starts_at)), 7 * (week - 1)), 0) : null,
      notAfter: kind === "follow" ? endsAt : beforeTheOthers,
    }
  })
  // Paid while the free call is still on: that one stays in sight.
  return { seats: free?.state === "booked" ? [free, ...seats] : seats, left: over ? 0 : seats.filter((s) => !s.call).length, endsAt }
}

function freeSeat(input: BankInput, now: Date): BankSeat | null {
  const calls = input.calls.filter((c) => c.kind === "free")
  const call = calls.find((c) => isOn(c, now)) ?? null
  const may = !calls.some(counts) && (input.applicationStatus === "new" || (input.applicationStatus !== "declined" && calls.length > 0))
  if (!call && !may) return null
  return { seat: FREE_SEAT, kind: "free", minutes: MINUTES.free, week: null, state: call ? "booked" : "open", call, notBefore: null, notAfter: null }
}

/** When the "book your next call" email is due, or null. `last` is when one last went out. */
export function nudgeDue(input: BankInput, last: string | null, now: Date): boolean {
  const { seats } = bankOf(input, now)
  if (!input.paidAt || seats.some((s) => s.state === "booked") || !seats.some((s) => s.state === "open")) return false
  const since = Math.max(Date.parse(input.paidAt), ...input.calls.filter((c) => c.kind !== "free").map((c) => (counts(c) ? Date.parse(c.ends_at) : 0)))
  if (now.getTime() - since < NUDGE_DAYS * DAY_MS) return false
  return last === null || Date.parse(last) < since
}
