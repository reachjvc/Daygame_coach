// @vitest-environment jsdom
/**
 * A PHONE CLOCK THAT JUMPS WHILE THE TRACKER IS OPEN IS CHECKED BEFORE A STOP COUNTS
 * (Time Log fixes, v3-r3-09).
 *
 * The page stamps with its own clock plus the difference it learned from the
 * server's answers (`serverClock`). A phone that re-set its clock while the
 * tracker stayed open (automatic time, travel, a manual fix) kept the old
 * difference until the next minute's check: a Stop in that minute saved three
 * hours too many, or, with the clock set back, an entry of no length, and said
 * "Stopped" either way. The page now notices the jump within a second and asks
 * the server, as it does on waking, before a Start or Stop counts.
 *
 * The server here always tells the true time in its `Date` header; only the
 * phone's clock moves.
 */

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { STORAGE_KEY } from "@/src/timetrack/config"
import { forgetServerClock } from "@/src/timetrack/serverClock"
import { stateToRows } from "@/src/timetrack/timetrackMapperService"
import { startTimer } from "@/src/timetrack/timetrackService"

import { wait } from "./deviceHarness"
import { fakeAccount } from "./fakeAccount"
import { baseState } from "./helpers"

const NOON = new Date(2026, 7, 10, 12, 0, 0)
const STARTED = new Date(2026, 7, 10, 11, 0, 0)
const HOUR = 3_600_000

/** How far the phone's clock is ahead of the true time */
let phoneAhead = 0
const trueNow = () => Date.now() - phoneAhead

const main = () => within(screen.getByRole("main"))

/** The tracker open on a timer that has run since 11:00, with an account that answers at once */
async function openWithTimerSinceEleven() {
  const copy = startTimer(
    baseState(),
    { description: "Gym", projectId: null, taskId: null, tagIds: [], billable: false },
    STARTED.toISOString(),
  ).state
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(copy))
  const account = fakeAccount(stateToRows(copy, "user-1"))
  vi.stubGlobal("fetch", async (url: string, init?: { method?: string; body?: string }) => {
    const answer = await account.fetch(url, init)
    const date = new Date(trueNow()).toUTCString()
    return { ...answer, headers: { get: (name: string) => (name.toLowerCase() === "date" ? date : null) } }
  })
  render(<TogglLab />)
  for (let i = 0; i < 10 && !screen.queryByRole("button", { name: /^Saved\./ }); i++) await wait(500)
  return { account, timerId: copy.entries.find((e) => e.duration < 0)!.id }
}

/** The phone's own clock is set `ms` forward (or back, when negative) while the page stays open */
function phoneClockIsSet(ms: number) {
  vi.setSystemTime(Date.now() + ms)
  phoneAhead += ms
}

/** Tap Stop and read the stored entry's length in seconds, with the true length at the tap */
async function stopNow(account: ReturnType<typeof fakeAccount>, timerId: string) {
  const trueLength = (trueNow() - STARTED.getTime()) / 1000
  fireEvent.click(main().getByRole("button", { name: "Stop timer" }))
  for (let i = 0; i < 12 && !account.entry(timerId)?.stopped_at; i++) await wait(500)
  const row = account.entry(timerId)
  const stored = (Date.parse(String(row?.stopped_at)) - Date.parse(String(row?.started_at))) / 1000
  return { stored, trueLength }
}

beforeEach(() => {
  window.localStorage.clear()
  forgetServerClock()
  vi.useFakeTimers()
  vi.setSystemTime(NOON)
  phoneAhead = 0
  window.history.replaceState(null, "", "/test/toggl")
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  forgetServerClock()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

describe("the phone's clock is changed while the tracker is open", () => {
  test("set 3 hours ahead: a Stop a second later saves the true length, not 3 hours more", async () => {
    const { account, timerId } = await openWithTimerSinceEleven()

    phoneClockIsSet(3 * HOUR)
    await wait(1_500)
    const { stored, trueLength } = await stopNow(account, timerId)

    expect(Math.abs(stored - trueLength), `stored ${stored} s for a timer that ran ${trueLength} s`).toBeLessThanOrEqual(2)
  })

  test("set 2 hours back: a Stop a second later saves the true length, not an entry of no length", async () => {
    const { account, timerId } = await openWithTimerSinceEleven()

    phoneClockIsSet(-2 * HOUR)
    await wait(1_500)
    const { stored, trueLength } = await stopNow(account, timerId)

    expect(Math.abs(stored - trueLength), `stored ${stored} s for a timer that ran ${trueLength} s`).toBeLessThanOrEqual(2)
  })
})
