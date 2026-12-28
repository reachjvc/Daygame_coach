/**
 * BOOKED CALLS (20261227100000_coaching_calls.sql), through the functions the site uses. What matters: two people never
 * get the same time, a bank is never spent twice, a move never loses the call, blocked hours hold, and no browser can
 * reach the tables. Runs on the TEST backend only.
 *
 * There is ONE coach, so his calendar is shared by every test here: each test books on dates of its own, far ahead.
 */
import { afterAll, describe, expect, test, vi } from "vitest"
import { getClient } from "../setup"
import { admin, newUser } from "@/tests/db/harness"
import { COACH_WORDING, COACH_WORDING_ID } from "@/src/quit/coachApply"

vi.mock("@/src/db/supabase", async (importOriginal) => (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal()))

const send = vi.hoisted(() => vi.fn())
vi.mock("@/src/email/sendEmail", () => ({ SITE_EMAIL: "support@example.com", sendEmail: send }))

import { book, callsView, cancel, cancelByCoach, closeCalls, closeCallsOf, giveBack, runCoachingMailClock } from "@/src/coaching/calls/callService"
import type { CallsView } from "@/src/coaching/calls/view"
import { markPaid, savePendingPayment } from "@/src/db/coachingPaymentsRepo"
import { applicationsOf, giveCall, markNudged } from "@/src/db/coachingApplicationsRepo"
import { blockedHours, bookCall, callsOf, callsToRemind, markReminded, saveMeetLink, setCallStatus, setDayHours, setWeeklyHours, type Booking, type StoredCall } from "@/src/db/coachingCallsRepo"

const EMAIL = "coachcalls-test@example.com"
const base = 4_000 + Math.floor(Date.now() / 1000) % 20_000
let dayNo = 0
/** A date no other test, and no earlier run, has used. */
const freshDay = () => new Date(Date.UTC(2030, 0, 1 + base + ++dayNo)).toISOString().slice(0, 10)

afterAll(async () => {
  const db = await getClient()
  try {
    await db.query(`DELETE FROM public.coaching_payments WHERE stripe_session_id LIKE 'cs_coachcalls_%'`)
    await db.query(`DELETE FROM public.coaching_applications WHERE email = $1`, [EMAIL])
    await db.query(`DELETE FROM public.coaching_day_hours WHERE day >= '2040-01-01'`)
  } finally {
    await db.end()
  }
})

/** Rows dated in the past: the table takes 30 applications an hour, and the other tests need theirs. */
const DAYS_AGO = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString()

async function man() {
  const user = await newUser("coach-caller")
  const { data, error } = await admin()
    .from("coaching_applications")
    .insert({ user_id: user.id, name: "Test Man", email: EMAIL, is_adult: true, quitting: "weed", why: "Now.", consent_wording_id: COACH_WORDING_ID, consent_wording: COACH_WORDING, status: "accepted", created_at: DAYS_AGO(3) })
    .select("id")
    .single()
  if (error) throw error
  return { user, id: data.id as string }
}
const booking = (m: { user: { id: string }; id: string }, day: string, time = "12:00", over: Partial<Booking> = {}): Booking => {
  const start = Date.parse(`${day}T${time}:00Z`)
  return {
    applicationId: m.id,
    userId: m.user.id,
    kind: "first",
    seat: 1,
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + 50 * 60_000).toISOString(),
    busyUntil: new Date(start + 65 * 60_000).toISOString(),
    timeZone: "Europe/Copenhagen",
    maxPerDay: 4,
    replaces: null,
    moveBefore: new Date(),
    ...over,
  }
}
const booked = async (b: Booking): Promise<StoredCall> => {
  const made = await bookCall(b)
  if (typeof made === "string") throw new Error(`not booked: ${made}`)
  return made
}

describe("booking a call", () => {
  test("two men tapping the same time at once: one gets it", async () => {
    const [a, b, day] = [await man(), await man(), freshDay()]
    const answers = await Promise.all([bookCall(booking(a, day)), bookCall(booking(b, day))])
    expect(answers.filter((x) => typeof x !== "string")).toHaveLength(1)
    expect(answers).toContain("taken")
  })

  test("the break after a call is kept free", async () => {
    const [a, b, day] = [await man(), await man(), freshDay()]
    await booked(booking(a, day, "12:00"))
    expect(await bookCall(booking(b, day, "13:00"))).toBe("taken")
    expect(typeof (await bookCall(booking(b, day, "13:30")))).toBe("object")
  })

  test("one man in two tabs books the same call once", async () => {
    const [a, day] = [await man(), freshDay()]
    const answers = await Promise.all([bookCall(booking(a, day, "11:00")), bookCall(booking(a, day, "15:00"))])
    expect(answers.filter((x) => typeof x !== "string")).toHaveLength(1)
    expect(answers).toContain("already")
  })

  test("a day takes no more calls than its limit", async () => {
    const [a, b, day] = [await man(), await man(), freshDay()]
    await booked(booking(a, day, "11:00"))
    expect(await bookCall(booking(b, day, "15:00", { maxPerDay: 1 }))).toBe("taken")
  })

  test("an hour he blocked is refused, also when the call only runs into it", async () => {
    const [a, day] = [await man(), freshDay()]
    // 13:00 in Copenhagen is 12:00 UTC in winter and 11:00 in summer: block both hours a 12:30 UTC call could touch.
    await setDayHours(day, [14, 15], true)
    expect((await blockedHours(day)).days.filter((d) => d.day === day)).toHaveLength(2)
    expect(await bookCall(booking(a, day, "12:30"))).toBe("taken")
  })
})

describe("moving and giving back", () => {
  test("a move keeps the calendar event and frees the old time", async () => {
    const [a, b, day] = [await man(), await man(), freshDay()]
    const old = await booked(booking(a, day, "11:00"))
    const moved = await booked(booking(a, day, "15:00", { replaces: old.id }))
    expect(moved).toMatchObject({ calendar_uid: old.calendar_uid, calendar_sequence: 1 })
    expect((await callsOf([a.id])).map((c) => c.id)).toEqual([moved.id])
    expect(typeof (await bookCall(booking(b, day, "11:00")))).toBe("object")
  })

  test("a move to a taken time leaves the call where it was", async () => {
    const [a, b, day] = [await man(), await man(), freshDay()]
    const mine = await booked(booking(a, day, "11:00"))
    await booked(booking(b, day, "15:00"))
    expect(await bookCall(booking(a, day, "15:00", { replaces: mine.id }))).toBe("taken")
    expect(await callsOf([a.id])).toMatchObject([{ id: mine.id, status: "booked" }])
  })

  test("nobody can move another man's call", async () => {
    const [a, b, day] = [await man(), await man(), freshDay()]
    const his = await booked(booking(a, day, "11:00"))
    expect(await bookCall(booking(b, day, "15:00", { replaces: his.id }))).toBe("late")
    expect(await callsOf([a.id])).toMatchObject([{ id: his.id, status: "booked" }])
  })

  test("a status changes only from what the caller saw", async () => {
    const [a, day] = [await man(), freshDay()]
    const c = await booked(booking(a, day))
    expect(await setCallStatus(c.id, ["booked"], "cancelled")).toMatchObject({ status: "cancelled" })
    expect(await setCallStatus(c.id, ["booked"], "used")).toBeNull()
  })

  test("a call from the owner stays open at least 30 days", async () => {
    const a = await man()
    await giveCall(a.id)
    const [mine] = await applicationsOf(a.user.id)
    expect(mine!.extra_calls).toBe(1)
    expect(Date.parse(mine!.calls_until!)).toBeGreaterThan(Date.now() + 29 * 86_400_000)
  })
})

/** The whole way through the service, on a clock of its own far ahead, with the emails caught. */
describe("a man and his calls", () => {
  const LINK = "https://meet.google.com/abc-defg-hij"
  const READY = { open: false, mode: null, missing: [] }
  const HOUR = 3_600_000
  const paidMan = async (at: Date) => {
    const m = await man()
    const session = `cs_coachcalls_${m.id}`
    await savePendingPayment({ application_id: m.id, user_id: m.user.id, livemode: true, attempt: 1, stripe_session_id: session, amount_cents: 50000, currency: "usd", terms_id: "coaching-terms-v1" }, null)
    await markPaid(session, { paymentIntentId: `pi_coachcalls_${m.id}`, amountCents: 50000, currency: "usd" })
    const { error } = await admin().from("coaching_payments").update({ paid_at: at.toISOString() }).eq("stripe_session_id", session)
    if (error) throw error
    return m
  }
  /** A morning 40 days after any other test's dates, so nobody else is in his calendar. */
  const morning = () => {
    dayNo += 40
    return new Date(`${freshDay()}T07:00:00Z`)
  }
  const mails = () => send.mock.calls.map(([e]) => e as { to: string; subject: string; text: string })
  const take = async (m: { user: { id: string } }, now: Date, slot = 0, moves: string | null = null, seat = 1) => {
    const its = (view: CallsView) => view.seats.find((s) => s.seat === seat)!
    const answer = await book(m.user.id, READY, { seat, startsAt: its(await callsView(m.user.id, READY, now)).slots[slot]!, timeZone: "Europe/London", moves }, now)
    if (!answer.ok) throw new Error(`not booked: ${answer.problem}`)
    return { ...its(answer.view).call!, minutes: its(answer.view).minutes, link: answer.view.link }
  }

  test("nothing can be booked until the owner has put in his video link", async () => {
    const [m, now] = [await paidMan(new Date()), morning()]
    await saveMeetLink(null)
    expect((await callsView(m.user.id, READY, now)).mode).toBe("closed")
    await saveMeetLink(LINK)
    expect((await callsView(m.user.id, READY, now)).mode).toBe("bank")
  })

  test("books his first call, gets the link by email, moves it, and cancelling in time gives it back", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    send.mockReset().mockResolvedValue("sent")
    const first = await take(m, now, 30)
    expect(first).toMatchObject({ minutes: 50, link: LINK, inTime: true })
    expect(mails().map((e) => e.to)).toEqual([EMAIL, "support@example.com"])
    const moved = await take(m, now, 40, first.id)
    expect(moved.startsAt).not.toBe(first.startsAt)
    const after = await cancel(m.user.id, READY, moved.id, now)
    expect(after.view).toMatchObject({ left: 4, seats: [{ state: "open", call: null }, {}, {}, {}] })
  })

  test("books all four ahead; cancelling one leaves the others", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    for (const seat of [1, 2, 3, 4]) await take(m, now, 0, null, seat)
    const view = await callsView(m.user.id, READY, now)
    expect(view.seats.map((s) => s.state)).toEqual(["booked", "booked", "booked", "booked"])
    const after = await cancel(m.user.id, READY, view.seats[1]!.call!.id, now)
    expect(after.view!.seats.map((s) => s.state)).toEqual(["booked", "open", "booked", "booked"])
  })

  test("a time that is not on offer is refused, however it was asked for", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    const night = new Date(now.getTime() + 116 * HOUR).toISOString()
    expect(await book(m.user.id, READY, { seat: 1, startsAt: night, timeZone: "Europe/London", moves: null }, now)).toMatchObject({ ok: false, problem: "taken" })
    expect(await callsOf([m.id])).toEqual([])
  })

  test("cancelling too late uses the call; the owner cancelling gives it back and says sorry", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    const call = await take(m, now)
    const late = new Date(Date.parse(call.startsAt) - 2 * HOUR)
    expect((await cancel(m.user.id, READY, call.id, late)).view).toMatchObject({ left: 3 })

    const other = await paidMan(now)
    const his = await take(other, now, 20)
    send.mockClear()
    await cancelByCoach(his.id, now)
    expect((await callsView(other.user.id, READY, now)).left).toBe(4)
    expect(mails()[0]!.text).toContain("Pick a new time")
  })

  test("a weekly blocked hour is not on offer, and opening it brings it back", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    const at11 = async () => (await callsView(m.user.id, READY, now)).seats[0]!.slots.filter((s) => new Date(s).toLocaleTimeString("en-GB", { timeZone: "Europe/Copenhagen", hour: "2-digit" }) === "11").length
    const open = await at11()
    for (let d = 1; d <= 7; d++) await setWeeklyHours(d, [], [11], true)
    const blocked = await at11()
    for (let d = 1; d <= 7; d++) await setWeeklyHours(d, [], [11], false)
    expect([open > 0, blocked, await at11()]).toEqual([true, 0, open])
  })

  test("the clock sends each reminder once, and a failed one again", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    const call = await take(m, now)
    const soon = new Date(Date.parse(call.startsAt) - HOUR)
    const his = () => mails().filter((e) => e.to === EMAIL && e.subject.startsWith("Our call is soon")).length
    send.mockReset().mockResolvedValue("failed")
    await runCoachingMailClock(soon)
    send.mockReset().mockResolvedValue("sent")
    await runCoachingMailClock(soon)
    await runCoachingMailClock(soon)
    expect(his()).toBe(1)
  })

  test("a marked reminder is not due again, and leaves the other one due", async () => {
    const [m, day] = [await man(), freshDay()]
    const c = await booked(booking(m, day))
    const before = new Date(Date.parse(c.starts_at) - HOUR)
    const due = async (which: "day" | "soon") => (await callsToRemind(which, before, new Date(c.starts_at))).some((x) => x.id === c.id)
    await markReminded(c.id, "soon", before)
    expect([await due("soon"), await due("day")]).toEqual([false, true])
  })

  test("the time of the last nudge is kept on the application", async () => {
    const m = await man()
    await markNudged(m.id, new Date("2030-01-01T00:00:00Z"))
    expect(Date.parse((await applicationsOf(m.user.id))[0]!.nudged_at!)).toBe(Date.parse("2030-01-01T00:00:00Z"))
  })

  test("5 days with nothing booked: one email, not two", async () => {
    const now = morning()
    const m = await paidMan(new Date(now.getTime() - 6 * 24 * HOUR))
    await saveMeetLink(LINK)
    send.mockReset().mockResolvedValue("sent")
    await runCoachingMailClock(now)
    await runCoachingMailClock(now)
    expect((send.mock.calls as [{ key: string }][]).filter(([e]) => e.key.includes(m.id))).toHaveLength(1)
  })

  test("a finished round never hides a new application's free call", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    await take(m, now)
    const later = new Date(now.getTime() + 60 * 24 * HOUR)
    expect((await callsView(m.user.id, READY, later)).mode).toBe("bank")
    const { error } = await admin().from("coaching_applications").insert({ user_id: m.user.id, name: "Test Man", email: EMAIL, is_adult: true, quitting: "weed", why: "Again.", created_at: DAYS_AGO(2), consent_wording_id: COACH_WORDING_ID, consent_wording: COACH_WORDING })
    if (error) throw error
    expect(await callsView(m.user.id, READY, later)).toMatchObject({ mode: "free", seats: [{ minutes: 15, state: "open" }] })
  })

  test("a call given back comes with 30 days to use it, and no extra call", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    const call = await take(m, now)
    await giveBack(call.id)
    const [mine] = await applicationsOf(m.user.id)
    expect(mine!.extra_calls).toBe(0)
    expect(Date.parse(mine!.calls_until!)).toBeGreaterThan(Date.now() + 29 * 24 * HOUR)
  })

  test("deleting an account calls off the call and tells the owner", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    await take(m, now)
    send.mockReset().mockResolvedValue("sent")
    await closeCallsOf(m.user.id)
    expect(await callsOf([m.id])).toMatchObject([{ status: "cancelled" }])
    expect(mails().some((e) => e.to === "support@example.com" && e.subject.startsWith("Call cancelled"))).toBe(true)
  })

  test("when the coaching stops, the call still ahead comes off", async () => {
    const now = morning()
    const m = await paidMan(now)
    await saveMeetLink(LINK)
    await take(m, now)
    await closeCalls(m.id, now)
    expect(await callsOf([m.id])).toMatchObject([{ status: "cancelled" }])
  })
})

describe("who can reach it", () => {
  test("a signed-in browser can read none of the tables and cannot book by itself", async () => {
    const a = await man()
    for (const table of ["coaching_calls", "coaching_settings", "coaching_weekly_off", "coaching_day_hours"]) {
      expect((await a.user.client.from(table).select("*").limit(1)).error?.code, table).toBe("42501")
    }
    const rpc = await a.user.client.rpc("coaching_give_call", { p_application: a.id, p_calls: 1 })
    expect(rpc.error?.code).toBe("42501")
  })
})
