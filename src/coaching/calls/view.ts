import { inTime, type Bank, type BankSeat } from "./bank"
import { freeSlots, type Busy, type Hours } from "./slots"

/** One call on his booking screen: where it stands, and the times it could be booked for or moved to. */
export interface SeatView extends Pick<BankSeat, "seat" | "minutes" | "week" | "state"> {
  call: {
    id: string
    startsAt: string
    /** False: too late, so cancelling uses it up and it cannot move. */
    inTime: boolean
  } | null
  slots: string[]
}

/** What his booking screen is drawn from. The server makes it (callService.ts); /test/booking makes a pretend one. */
export interface CallsView {
  /** free: the 15-minute call. bank: the calls he paid for. none: nothing to book here. closed: booking is not open. */
  mode: "free" | "bank" | "none" | "closed"
  /** The coach's video link: every call uses it. */
  link: string
  seats: SeatView[]
  left: number
}

export function viewOf(bank: Bank, paid: boolean, link: string, hours: Hours, busy: readonly Busy[], now: Date): CallsView {
  const seats = bank.seats.map(({ seat, minutes, week, state, call, notBefore, notAfter }): SeatView => {
    const on = state === "booked" ? call : null
    const mayPick = state === "open" || (on !== null && inTime(on, now))
    const slots = mayPick ? freeSlots({ now, minutes, notBefore, notAfter, hours, busy: busy.filter((b) => b.id !== on?.id) }) : []
    return {
      seat,
      minutes,
      week,
      state,
      call: on && { id: on.id, startsAt: on.starts_at, inTime: inTime(on, now) },
      slots: on ? slots.filter((s) => Date.parse(s) !== Date.parse(on.starts_at)) : slots,
    }
  })
  return { mode: paid ? "bank" : "free", link, seats, left: bank.left }
}

export type CallProblem = "taken" | "already" | "late" | "tooMany" | "failed"
/** After every tap the screen gets the whole truth back, whether it worked or not. */
export type CallAnswer = { ok: true; view: CallsView } | { ok: false; problem: CallProblem; view: CallsView | null }

/** Which call, at what time. `moves`: the booked call that gives way to it, or null for a new one. */
export interface CallAsk {
  seat: number
  startsAt: string
  timeZone: string
  moves: string | null
}
export interface CallActions {
  book: (ask: CallAsk) => Promise<CallAnswer>
  cancel: (id: string) => Promise<CallAnswer>
}
