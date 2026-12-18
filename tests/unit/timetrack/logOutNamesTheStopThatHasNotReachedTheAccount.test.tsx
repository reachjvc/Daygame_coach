// @vitest-environment jsdom
/**
 * LOG OUT NAMES THE CHANGE THAT HAS NOT REACHED THE ACCOUNT, AND SAYS WHAT A LOST STOP COSTS.
 *
 * Time Log QA u5-r2-03: "1 change hasn't reached your account yet ... lose it?" did not say it was
 * the Stop of a running timer; after "Log out anyway" the timer kept running on the account.
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { LogOutButton, SEND_BEFORE_LOG_OUT_MS } from "@/components/LogOutButton"
import { ACCOUNT_KEY, PENDING_BASES_KEY, PENDING_KEY, STORAGE_KEY } from "@/src/timetrack/config"
import { stateToRows } from "@/src/timetrack/timetrackMapperService"
import { stopTimer } from "@/src/timetrack/timetrackService"
import { epochSeconds } from "@/src/timetrack/timetrackFormatService"
import { namedUnsentChanges } from "@/src/timetrack/unsentWordsService"
import type { TimetrackState } from "@/src/timetrack/types"

import { wait } from "./deviceHarness"
import { baseState, entry } from "./helpers"

vi.mock("@/src/db/signOutRequest", () => ({ signOut: async () => {} }))

const OWNER = "user-1"
const shape = entry("secret", "2026-08-10", "09:00", "10:00", { description: "A SECRET timer" })
const running = (): TimetrackState => baseState({ entries: [{ ...shape, stop: null, duration: -epochSeconds(shape.start) }] })

beforeEach(() => {
  window.localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2026-08-10T11:00:00.000Z"))
  vi.stubGlobal("caches", { keys: async () => [], delete: async () => true })
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
})

function stopWaitingWithItsBase() {
  const stopped = stopTimer(running(), "2026-08-10T10:30:00.000Z").state
  window.localStorage.setItem(ACCOUNT_KEY, OWNER)
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stopped))
  const was = stateToRows(running(), OWNER).timetrack_entries.find((e) => e.id === "secret")
  const now = stateToRows(stopped, OWNER).timetrack_entries.find((e) => e.id === "secret")
  window.localStorage.setItem(PENDING_KEY, JSON.stringify({ timetrack_entries: [now] }))
  window.localStorage.setItem(PENDING_BASES_KEY, JSON.stringify({ bases: { "timetrack_entries/secret": { v: "v1", row: was } }, tagSets: {} }))
  return { was, now }
}

describe("the Log Out question", () => {
  test("names the Stop that is waiting and says the timer keeps running", async () => {
    stopWaitingWithItsBase()
    render(<LogOutButton>{({ onClick }) => <button onClick={onClick}>Log Out</button>}</LogOutButton>)
    fireEvent.click(screen.getByRole("button", { name: "Log Out" }))
    await wait(SEND_BEFORE_LOG_OUT_MS + 500)
    const asked = screen.getByTestId("log-out-unsent").textContent ?? ""
    expect(asked).toContain("Your Stop of “A SECRET timer” has not reached your account")
    expect(asked).toContain("keeps running")
  })
})

describe("namedUnsentChanges", () => {
  test("a queued change to a stopped entry that was never running is a change, not a Stop", () => {
    const { now } = stopWaitingWithItsBase()
    const sentences = namedUnsentChanges({ timetrack_entries: [now!] }, {})
    expect(sentences).toEqual(["Your change to “A SECRET timer” has not reached your account."])
  })

  test("names at most three and counts the rest", () => {
    const { now } = stopWaitingWithItsBase()
    const five = [1, 2, 3, 4, 5].map((n) => ({ ...now!, id: `e${n}`, description: `Job ${n}` }))
    const sentences = namedUnsentChanges({ timetrack_entries: five }, {})
    expect(sentences).toHaveLength(4)
    expect(sentences[3]).toBe("And 2 more.")
  })
})
