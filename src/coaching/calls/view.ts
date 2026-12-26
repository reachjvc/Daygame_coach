import type { BankSeat } from "./bank"
import type { CallKind } from "./rules"

/** What his booking screen is drawn from. The server makes it (callService.ts); /test/booking makes a pretend one. */
export interface CallsView {
  /** free: the 15-minute call. bank: the calls he paid for. none: nothing to book here. closed: booking is not open. */
  mode: "free" | "bank" | "none" | "closed"
  upcoming: {
    id: string
    kind: CallKind
    startsAt: string
    minutes: number
    link: string
    /** False: too late, so cancelling uses it up. */
    inTime: boolean
    /** Other times it could move to. */
    slots: string[]
  } | null
  next: { minutes: number; slots: string[] } | null
  seats: BankSeat[]
  left: number
  /** The day unused calls end, or null while the first call is not booked. */
  endsAt: string | null
}

export type CallProblem = "taken" | "already" | "late" | "tooMany" | "failed"
/** After every tap the screen gets the whole truth back, whether it worked or not. */
export type CallAnswer = { ok: true; view: CallsView } | { ok: false; problem: CallProblem; view: CallsView | null }

export interface CallActions {
  book: (startsAt: string, timeZone: string, moves: string | null) => Promise<CallAnswer>
  cancel: (id: string) => Promise<CallAnswer>
}
