// @vitest-environment jsdom
/**
 * ONLY THE LEFTOVER SECOND TAP OF A DOUBLE TAP IS EATEN (time-log fixes, batch 3, find y1-r6-01).
 *
 * The first tap on Done closes the sheet; the second lands on the round play
 * button of the row under the same spot and starts a timer he never chose.
 * For a moment after a tap closes a sheet, a click on that same spot is taken.
 * A click anywhere else, or later, or a press that is not a click (a held
 * finger making a block) goes through. Yesterday's version covered the whole
 * screen for 350 ms and ate a deliberate press too.
 */

import { cleanup, createEvent, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { STORAGE_KEY } from "@/src/timetrack/config"

import { baseState, entry } from "./helpers"

const NOW = new Date(2026, 7, 10, 12, 0, 0, 0)
const SPOT = { clientX: 200, clientY: 700, detail: 1 }
const ELSEWHERE = { clientX: 40, clientY: 120, detail: 1 }

// the page's own clock for taps (`performance.now`), held by the test. The row's play button also keeps a
// 400 ms memory of its last tap in the page, so every test starts 10 s after the one before.
// It starts from the real clock: in a full run an earlier file can leave a tap in that memory, stamped with real time,
// and from 0 the tap below came "before" it and was ignored.
let tapClock = performance.now()

async function closeTheSheetWithATapOnDone() {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), media: query, addEventListener: () => {}, removeEventListener: () => {} }))
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(baseState({ entries: [entry(1, "2026-08-10", "08:00", "09:00", { description: "Email" })] })))
  render(<TogglLab />)
  await screen.findByRole("navigation", { name: "Sections" })
  fireEvent.click(screen.getByText("Email"))
  const sheet = within(screen.getByRole("dialog", { name: /time entry/i }))
  fireEvent.click(sheet.getByRole("button", { name: "Done" }), SPOT)
  expect(screen.queryByRole("dialog", { name: /time entry/i })).toBeNull()
}

const timerRuns = () => screen.queryByRole("button", { name: "Stop timer" }) !== null
const playButton = () => screen.getByRole("button", { name: "Continue this entry" })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(NOW)
  tapClock += 10_000
  vi.spyOn(performance, "now").mockImplementation(() => tapClock)
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })))
  Element.prototype.scrollIntoView = vi.fn()
  window.history.replaceState(null, "", "/test/toggl")
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

describe("a moment after a tap closes a sheet", () => {
  test("a second tap on the same spot does not start the row's timer", async () => {
    await closeTheSheetWithATapOnDone()
    fireEvent.click(playButton(), SPOT)
    expect(timerRuns()).toBe(false)
  })

  test("a tap somewhere else is a real tap and starts the timer", async () => {
    await closeTheSheetWithATapOnDone()
    fireEvent.click(playButton(), ELSEWHERE)
    expect(timerRuns()).toBe(true)
  })

  test("a tap on the same spot a second later is a real tap", async () => {
    await closeTheSheetWithATapOnDone()
    tapClock += 1000
    fireEvent.click(playButton(), SPOT)
    expect(timerRuns()).toBe(true)
  })

  test("a press on the same spot that is not yet a click (a finger going down) is left alone", async () => {
    await closeTheSheetWithATapOnDone()
    const press = createEvent.pointerDown(playButton(), SPOT)
    fireEvent(playButton(), press)
    expect(press.defaultPrevented).toBe(false)
  })
})
