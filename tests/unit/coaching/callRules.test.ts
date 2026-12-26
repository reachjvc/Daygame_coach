// @vitest-environment node
/** His calls: which one he may book next, and which times are on offer. Fixed clock: Monday 11 January 2027, 09:00 in Copenhagen. */
import { describe, expect, it } from "vitest"

import { bankOf, inTime, nudgeDue, type BankInput, type Call } from "@/src/coaching/calls/bank"
import { copenhagenDay, sayWhen } from "@/src/coaching/calls/clock"
import { freeSlots } from "@/src/coaching/calls/slots"

const NOW = new Date("2027-01-11T08:00:00Z")
const DAY = 86_400_000
const at = (days: number, hour = 12) => new Date(Date.parse(`2027-01-11T${hour}:00:00Z`) + days * DAY).toISOString()
let n = 0
const call = (kind: Call["kind"], days: number, status: Call["status"] = "booked"): Call => ({ id: `c${++n}`, kind, starts_at: at(days), ends_at: new Date(Date.parse(at(days)) + 30 * 60_000).toISOString(), status })
const paid = (calls: Call[], over: Partial<BankInput> = {}): BankInput => ({ applicationStatus: "accepted", paidAt: at(-30), extraCalls: 0, callsUntil: null, calls, days: 30, ...over })
const applied = (calls: Call[], applicationStatus = "new"): BankInput => ({ applicationStatus, paidAt: null, extraCalls: 0, callsUntil: null, calls, days: 30 })

describe("the free call", () => {
  it("is one 15-minute call for a new application", () => {
    expect(bankOf(applied([]), NOW).next).toMatchObject({ kind: "free", minutes: 15 })
  })
  it("cannot be had twice, but a cancelled one can be booked again", () => {
    expect(bankOf(applied([call("free", -1)]), NOW).next).toBeNull()
    expect(bankOf(applied([call("free", 2, "cancelled")]), NOW).next).not.toBeNull()
  })
  it("can still move, or be booked again after the coach called it off, once he was answered", () => {
    expect(bankOf(applied([call("free", 2)], "accepted"), NOW).next).not.toBeNull()
    expect(bankOf(applied([call("free", 2, "cancelled")], "called"), NOW).next).not.toBeNull()
    expect(bankOf(applied([call("free", 2, "cancelled")], "declined"), NOW).next).toBeNull()
  })
  it("is not for someone already answered", () => {
    expect(bankOf(applied([], "called"), NOW).next).toBeNull()
  })
})

describe("the bank of calls he paid for", () => {
  it("starts with a 50-minute call he can book right away", () => {
    const bank = bankOf(paid([]), NOW)
    expect(bank.next).toMatchObject({ kind: "first", minutes: 50, notBefore: null })
    expect(bank.left).toBe(4)
  })
  it("then opens one 30-minute call in each of weeks 2, 3 and 4 after the first", () => {
    const first = call("first", -3)
    const opens = (calls: Call[]) => bankOf(paid(calls), NOW).next
    expect(opens([first])).toMatchObject({ kind: "follow", minutes: 30 })
    expect(copenhagenDay(opens([first])!.notBefore!)).toBe("2027-01-15")
    expect(copenhagenDay(opens([first, call("follow", -2)])!.notBefore!)).toBe("2027-01-22")
    expect(copenhagenDay(opens([first, call("follow", -2), call("follow", -1)])!.notBefore!)).toBe("2027-01-29")
  })
  it("is empty after four calls, and one from the owner opens at once", () => {
    const four = [call("first", -20), call("follow", -12), call("follow", -5), call("follow", -1)]
    expect(bankOf(paid(four), NOW).next).toBeNull()
    expect(bankOf(paid(four, { extraCalls: 1, callsUntil: at(29) }), NOW).next).toMatchObject({ kind: "follow", notBefore: null })
  })
  it("a call cancelled too late is spent; one given back is not", () => {
    expect(bankOf(paid([call("first", -3), call("follow", 0, "used")]), NOW).left).toBe(2)
    expect(bankOf(paid([call("first", -3), call("follow", 0, "returned")]), NOW).left).toBe(3)
  })
  it("ends 44 days after the first call, unless the owner gave more time", () => {
    const first = call("first", -45)
    expect(bankOf(paid([first]), NOW)).toMatchObject({ next: null, left: 0 })
    expect(bankOf(paid([first], { extraCalls: 1, callsUntil: at(29) }), NOW).next).not.toBeNull()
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
  const input = paid([call("first", -6)])
  it("is due 5 days after the last call when nothing is booked, once", () => {
    expect(nudgeDue(input, null, NOW)).toBe(true)
    expect(nudgeDue(input, at(-1), NOW)).toBe(false)
  })
  it("is not due with a call booked, or before the 5 days", () => {
    expect(nudgeDue(paid([call("first", -6), call("follow", 2)]), null, NOW)).toBe(false)
    expect(nudgeDue(paid([call("first", -4)]), null, NOW)).toBe(false)
  })
})

describe("the times on offer", () => {
  const none = { weekly: [], days: [] }
  const ask = { now: NOW, minutes: 30, notBefore: null, notAfter: null, hours: none, busy: [] }
  const on = (slots: string[], day: string) => slots.filter((s) => copenhagenDay(new Date(s)) === day).map((s) => sayWhen(s, "Europe/Copenhagen").slice(-23, -18))
  const TUE = "2027-01-12"

  it("are every half hour from 11:00, and the last call ends by 20:00", () => {
    const times = on(freeSlots(ask), TUE)
    expect([times[0], times.at(-1), times.length]).toEqual(["11:00", "19:30", 18])
    expect(on(freeSlots({ ...ask, minutes: 50 }), TUE).at(-1)).toBe("19:00")
  })
  it("start 12 hours from now and stop 14 days ahead", () => {
    const slots = freeSlots(ask)
    expect(slots[0]).toBe("2027-01-12T10:00:00.000Z")
    expect(copenhagenDay(new Date(slots.at(-1)!))).toBe("2027-01-24")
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
    expect(on(freeSlots({ ...ask, hours: { weekly, days: [] } }), "2027-01-13")[0]).toBe("11:00")
    expect(on(freeSlots({ ...ask, hours: { weekly, days: [{ day: TUE, hour: 11, off: false }] } }), TUE)[0]).toBe("11:00")
  })
  it("keep 15 minutes free after a call, on both sides", () => {
    const busy = [{ id: "b", starts_at: "2027-01-12T12:00:00.000Z", busy_until: "2027-01-12T12:45:00.000Z" }]
    const times = on(freeSlots({ ...ask, busy }), TUE)
    expect(times).toEqual(expect.arrayContaining(["12:00", "14:00"]))
    for (const t of ["12:30", "13:00", "13:30"]) expect(times).not.toContain(t)
  })
  it("offer nothing more on a day with 4 calls", () => {
    const busy = [10, 12, 14, 16].map((h) => ({ id: `b${h}`, starts_at: `2027-01-12T${h}:00:00.000Z`, busy_until: `2027-01-12T${h}:45:00.000Z` }))
    expect(on(freeSlots({ ...ask, busy }), TUE)).toEqual([])
  })
  it("stay at 11:00 Copenhagen time when the clocks change", () => {
    const slots = freeSlots({ ...ask, now: new Date("2027-03-26T08:00:00Z") })
    expect(on(slots, "2027-03-27")[0]).toBe("11:00")
    expect(on(slots, "2027-03-28")[0]).toBe("11:00")
    expect(slots).toContain("2027-03-28T09:00:00.000Z")
  })
})
