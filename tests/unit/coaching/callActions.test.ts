// @vitest-environment node
/** Booking and the owner's calendar are server actions, reachable by a direct POST: each checks who asks. */
import { beforeEach, describe, expect, it, vi } from "vitest"

const access = vi.hoisted(() => ({ value: {} as object }))
const service = vi.hoisted(() => ({ book: vi.fn(), cancel: vi.fn(), cancelByCoach: vi.fn(), giveBack: vi.fn() }))
const repo = vi.hoisted(() => ({ blockedHours: vi.fn(), bookedCalls: vi.fn(), saveMeetLink: vi.fn(), setDayHours: vi.fn(), setWeeklyHours: vi.fn() }))
vi.mock("@/src/coaching/access", () => ({ coachingAccess: async () => access.value }))
vi.mock("@/src/coaching/calls/callService", () => service)
vi.mock("@/src/db/coachingCallsRepo", () => repo)
vi.mock("@/src/db/coachingApplicationsRepo", () => ({ giveCall: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`to ${to}`)
  },
}))

import { changeCall, saveHours, saveLink } from "@/app/admin/coaching/calendar/actions"
import { bookMyCall, cancelMyCall } from "@/app/coaching/call/actions"
import { resetRateLimits } from "@/src/timetrack/rateLimitService"

const ID = "8c75ac0e-e4d2-4bad-801e-551742909afb"
const START = "2027-01-12T10:00:00.000Z"
const me = { userId: "user-1", owner: false, ready: { open: false, mode: null, missing: [] } }
const form = (fields: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(fields)) f.set(k, v)
  return f
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  resetRateLimits()
  for (const f of [...Object.values(service), ...Object.values(repo)]) f.mockReset()
  service.book.mockResolvedValue({ ok: true, view: null })
  repo.blockedHours.mockResolvedValue({ weekly: [], days: [{ day: "2027-01-12", hour: 11, off: false }, { day: "2027-01-13", hour: 11, off: true }] })
  access.value = me
})

describe("his own taps", () => {
  it("refuse someone signed out", async () => {
    access.value = { ...me, userId: null }
    await expect(bookMyCall(START, "Europe/Paris", null)).rejects.toThrow("Not allowed")
    await expect(cancelMyCall(ID)).rejects.toThrow("Not allowed")
  })
  it("book for the signed-in account only", async () => {
    await bookMyCall(START, "Europe/Paris", null)
    expect(service.book).toHaveBeenCalledWith("user-1", me.ready, { startsAt: START, timeZone: "Europe/Paris", moves: null })
  })
  it("stop after 12 changes in an hour, because each sends emails", async () => {
    for (let i = 0; i < 12; i++) await bookMyCall(START, "Europe/Paris", null)
    expect(await bookMyCall(START, "Europe/Paris", null)).toMatchObject({ ok: false, problem: "tooMany" })
    expect(service.book).toHaveBeenCalledTimes(12)
  })
  it("answer 'failed' instead of an error page when the database is away", async () => {
    service.book.mockRejectedValue(new Error("away"))
    expect(await bookMyCall(START, "Europe/Paris", null)).toMatchObject({ ok: false, problem: "failed" })
  })
})

describe("the owner's calendar", () => {
  const change = { every: false, day: "2027-01-12", hours: [11, 12], off: true }
  it("refuses anyone else", async () => {
    await expect(saveHours(change)).rejects.toThrow("Not allowed")
    await expect(saveLink(form({ link: "https://meet.google.com/a" }))).rejects.toThrow("Not allowed")
    await expect(changeCall(form({ id: ID, what: "return" }))).rejects.toThrow("Not allowed")
  })
  it("blocks one date, or a weekday and only that weekday's own dates", async () => {
    access.value = { ...me, owner: true }
    await saveHours(change)
    expect(repo.setDayHours).toHaveBeenCalledWith("2027-01-12", [11, 12], true)
    await saveHours({ ...change, every: true })
    expect(repo.setWeeklyHours).toHaveBeenCalledWith(2, ["2027-01-12"], [11, 12], true)
  })
  it("refuses hours outside his day", async () => {
    access.value = { ...me, owner: true }
    await expect(saveHours({ ...change, hours: [3] })).rejects.toThrow("Not hours")
  })
  it("keeps the link while calls are booked on it", async () => {
    access.value = { ...me, owner: true }
    repo.bookedCalls.mockResolvedValue([{ id: ID }])
    await expect(saveLink(form({ link: "" }))).rejects.toThrow("link=busy")
    expect(repo.saveMeetLink).not.toHaveBeenCalled()
  })
  it("takes a link pasted without https, and refuses what is not a link", async () => {
    access.value = { ...me, owner: true }
    await expect(saveLink(form({ link: "meet.google.com/abc" }))).rejects.toThrow("to /admin/coaching/calendar")
    expect(repo.saveMeetLink).toHaveBeenCalledWith("https://meet.google.com/abc")
    await expect(saveLink(form({ link: "hello there" }))).rejects.toThrow("link=bad")
    expect(repo.saveMeetLink).toHaveBeenCalledTimes(1)
  })
})
