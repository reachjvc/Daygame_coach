// @vitest-environment node
/** His calls: which ones he may book, and which times are on offer. Fixed clock: Monday 11 January 2027, 09:00 in Copenhagen. */
import { describe, expect, it } from "vitest"

import { bankOf, inTime, isLive, nudgeDue, type Bank, type BankInput, type Call } from "@/src/coaching/calls/bank"
import { copenhagenDay, sayWhen } from "@/src/coaching/calls/clock"
import { freeSlots } from "@/src/coaching/calls/slots"

const NOW = new Date("2027-01-11T08:00:00Z")
const DAY = 86_400_000
const at = (days: number, hour = 12) => new Date(Date.parse(`2027-01-11T${hour}:00:00Z`) + days * DAY).toISOString()
let n = 0
/** A paid call sits in the seat of its week: 1 the first call, 2-4 weeks 2-4, 5 an extra one. */
const call = (seat: number, days: number, status: Call["status"] = "booked"): Call => ({ id: `c${++n}`, kind: seat === 0 ? "free" : seat === 1 ? "first" : "follow", seat, starts_at: at(days), ends_at: new Date(Date.parse(at(days)) + 30 * 60_000).toISOString(), status })
const states = (bank: Bank) => bank.seats.map((s) => s.state)
const seatOf = (bank: Bank, seat: number) => bank.seats.find((s) => s.seat === seat)!
const paid = (calls: Call[], over: Partial<BankInput> = {}): BankInput => ({ applicationStatus: "accepted", paidAt: at(-30), extraCalls: 0, callsUntil: null, calls, days: 30, ...over })
const applied = (calls: Call[], applicationStatus = "new"): BankInput => ({ applicationStatus, paidAt: null, extraCalls: 0, callsUntil: null, calls, days: 30 })

describe("the free call", () => {
  it("is one 15-minute call for a new application", () => {
    expect(bankOf(applied([]), NOW).seats).toMatchObject([{ kind: "free", minutes: 15, state: "open" }])
  })
  it("cannot be had twice, but a cancelled one can be booked again", () => {
    expect(bankOf(applied([call(0, -1)]), NOW).seats).toEqual([])
    expect(states(bankOf(applied([call(0, 2, "cancelled")]), NOW))).toEqual(["open"])
  })
  it("stays on, or can be booked again after the coach called it off, once he was answered", () => {
    expect(states(bankOf(applied([call(0, 2)], "accepted"), NOW))).toEqual(["booked"])
    expect(states(bankOf(applied([call(0, 2, "cancelled")], "called"), NOW))).toEqual(["open"])
    expect(bankOf(applied([call(0, 2, "cancelled")], "declined"), NOW).seats).toEqual([])
  })
  it("is not for someone already answered", () => {
    expect(bankOf(applied([], "called"), NOW).seats).toEqual([])
  })
  it("stays in sight when he pays before it was held", () => {
    expect(states(bankOf(paid([call(0, 2)]), NOW))).toEqual(["booked", "open", "later", "later", "later"])
  })
})

describe("the bank of calls he paid for", () => {
  it("starts with a 50-minute call; the others wait until it has a time", () => {
    const bank = bankOf(paid([]), NOW)
    expect(states(bank)).toEqual(["open", "later", "later", "later"])
    expect(bank.seats[0]).toMatchObject({ kind: "first", minutes: 50, notBefore: null })
    expect(bank.left).toBe(4)
  })
  it("then opens weeks 2, 3 and 4 all at once, each from its own week", () => {
    const bank = bankOf(paid([call(1, 4)]), NOW)
    expect(states(bank)).toEqual(["booked", "open", "open", "open"])
    expect(bank.seats.slice(1).map((s) => copenhagenDay(s.notBefore!))).toEqual(["2027-01-22", "2027-01-29", "2027-02-05"])
    expect(bank.seats[1]).toMatchObject({ kind: "follow", minutes: 30 })
  })
  it("a cancelled week opens again in its own week, and the weeks after it stay booked", () => {
    const bank = bankOf(paid([call(1, 4), call(2, 11, "cancelled"), call(3, 18), call(4, 25)]), NOW)
    expect(states(bank)).toEqual(["booked", "open", "booked", "booked"])
    expect(copenhagenDay(seatOf(bank, 2).notBefore!)).toBe("2027-01-22")
  })
  it("the first call can only move to before the calls booked after it", () => {
    const second = call(2, 11)
    expect(seatOf(bankOf(paid([call(1, 4), second]), NOW), 1).notAfter!.getTime()).toBeLessThan(Date.parse(second.starts_at))
    expect(seatOf(bankOf(paid([call(1, 4)]), NOW), 1).notAfter).toBeNull()
  })
  it("is empty after four calls, and one from the owner opens at once", () => {
    const four = [call(1, -20), call(2, -12), call(3, -5), call(4, -1)]
    expect(isLive(bankOf(paid(four), NOW))).toBe(false)
    expect(seatOf(bankOf(paid(four, { extraCalls: 1, callsUntil: at(29) }), NOW), 5)).toMatchObject({ state: "open", kind: "follow", week: null, notBefore: null })
  })
  it("a call cancelled too late is spent; one given back is not", () => {
    expect(bankOf(paid([call(1, -3), call(2, 0, "used")]), NOW).left).toBe(2)
    expect(bankOf(paid([call(1, -3), call(2, 0, "returned")]), NOW).left).toBe(3)
  })
  it("ends 44 days after the first call, unless the owner gave more time", () => {
    const first = call(1, -45)
    expect(bankOf(paid([first]), NOW).left).toBe(0)
    expect(isLive(bankOf(paid([first]), NOW))).toBe(false)
    expect(isLive(bankOf(paid([first], { extraCalls: 1, callsUntil: at(29) }), NOW))).toBe(true)
  })
})

describe("moving and cancelling", () => {
  const soon = (kind: Call["kind"]) => ({ kind, starts_at: new Date(NOW.getTime() + 11 * 3_600_000).toISOString() })
  it("a paid call is too late to move 11 hours before; a free one is not", () => {
    expect(inTime(soon("follow"), NOW)).toBe(false)
    expect(inTime(soon("free"), NOW)).toBe(true)
  })
})

describe("the 'book your next call' email", () => {
  const input = paid([call(1, -6)])
  it("is due 5 days after the last call when nothing is booked, once", () => {
    expect(nudgeDue(input, null, NOW)).toBe(true)
    expect(nudgeDue(input, at(-1), NOW)).toBe(false)
  })
  it("is not due with a call booked, or before the 5 days", () => {
    expect(nudgeDue(paid([call(1, -6), call(2, 2)]), null, NOW)).toBe(false)
    expect(nudgeDue(paid([call(1, -4)]), null, NOW)).toBe(false)
  })
})

describe("the times on offer", () => {
  const none = { weekly: [], days: [] }
  const ask = { now: NOW, minutes: 30, notBefore: null, notAfter: null, hours: none, busy: [] }
  const on = (slots: string[], day: string) => slots.filter((s) => copenhagenDay(new Date(s)) === day).map((s) => sayWhen(s, "Europe/Copenhagen").slice(-23, -18))
  const TUE = "2027-01-19"

  it("are every half hour from 11:00, and the last call ends by 20:00", () => {
    const times = on(freeSlots(ask), TUE)
    expect([times[0], times.at(-1), times.length]).toEqual(["11:00", "19:30", 18])
    expect(on(freeSlots({ ...ask, minutes: 50 }), TUE).at(-1)).toBe("19:00")
  })
  const daysOn = (slots: string[]) => [...new Set(slots.map((s) => copenhagenDay(new Date(s))))]
  it("start on the third day from today, whatever the hour: on the 28th, the 31st", () => {
    for (const now of ["2026-12-27T23:30:00Z", "2026-12-28T10:00:00Z", "2026-12-28T22:30:00Z"]) expect(freeSlots({ ...ask, now: new Date(now) })[0]).toBe("2026-12-31T10:00:00.000Z")
  })
  it("are for 14 days", () => {
    expect(daysOn(freeSlots(ask))).toHaveLength(14)
    expect(daysOn(freeSlots(ask)).at(-1)).toBe("2027-01-27")
  })
  it("of a later week start in that week, and are for 14 days too", () => {
    const days = daysOn(freeSlots({ ...ask, notBefore: new Date("2027-02-04T23:00:00Z") }))
    expect([days[0], days.length]).toEqual(["2027-02-05", 14])
  })
  it("leave out a blocked hour and any call that would run into it", () => {
    const hours = { weekly: [], days: [{ day: TUE, hour: 14, off: true }] }
    const times = on(freeSlots({ ...ask, minutes: 50, hours }), TUE)
    expect(times).toContain("13:00")
    for (const t of ["13:30", "14:00", "14:30"]) expect(times).not.toContain(t)
    expect(times).toContain("15:00")
  })
  it("follow the week, unless that date says otherwise", () => {
    const weekly = [{ weekday: 2, hour: 11 }]
    expect(on(freeSlots({ ...ask, hours: { weekly, days: [] } }), TUE)[0]).toBe("12:00")
    expect(on(freeSlots({ ...ask, hours: { weekly, days: [] } }), "2027-01-20")[0]).toBe("11:00")
    expect(on(freeSlots({ ...ask, hours: { weekly, days: [{ day: TUE, hour: 11, off: false }] } }), TUE)[0]).toBe("11:00")
  })
  it("keep 15 minutes free after a call, on both sides", () => {
    const busy = [{ id: "b", starts_at: "2027-01-19T12:00:00.000Z", busy_until: "2027-01-19T12:45:00.000Z" }]
    const times = on(freeSlots({ ...ask, busy }), TUE)
    expect(times).toEqual(expect.arrayContaining(["12:00", "14:00"]))
    for (const t of ["12:30", "13:00", "13:30"]) expect(times).not.toContain(t)
  })
  it("offer nothing more on a day with 4 calls", () => {
    const busy = [10, 12, 14, 16].map((h) => ({ id: `b${h}`, starts_at: `2027-01-19T${h}:00:00.000Z`, busy_until: `2027-01-19T${h}:45:00.000Z` }))
    expect(on(freeSlots({ ...ask, busy }), TUE)).toEqual([])
  })
  it("stay at 11:00 Copenhagen time when the clocks change", () => {
    const slots = freeSlots({ ...ask, now: new Date("2027-03-24T08:00:00Z") })
    expect(on(slots, "2027-03-27")[0]).toBe("11:00")
    expect(on(slots, "2027-03-28")[0]).toBe("11:00")
    expect(slots).toContain("2027-03-28T09:00:00.000Z")
  })
})
