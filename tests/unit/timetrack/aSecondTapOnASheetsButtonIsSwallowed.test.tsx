// @vitest-environment jsdom
/**
 * A DOUBLE TAP ON DONE OR START DOES NOT PRESS WHAT LIES UNDER THE SHEET
 * (time-log fixes, batch 3, finds y1-r6-01 and y1-r6-02).
 *
 * The first tap saves and closes the sheet; the second landed on the round
 * play button of the row under the same spot and started a timer he never
 * chose. For a moment after a sheet closes, a clear layer covers the screen
 * and takes taps. jsdom cannot aim a finger, so the test looks for the layer.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { STORAGE_KEY } from "@/src/timetrack/config"

import { baseState, entry } from "./helpers"

const NOW = new Date(2026, 7, 10, 12, 0, 0, 0)
const shield = () => screen.queryByTestId("tap-shield")

async function openFirstRowSheet() {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), media: query, addEventListener: () => {}, removeEventListener: () => {} }))
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(baseState({ entries: [entry(1, "2026-08-10", "08:00", "09:00", { description: "Email" })] })))
  render(<TogglLab />)
  await screen.findByRole("navigation", { name: "Sections" })
  fireEvent.click(screen.getByText("Email"))
  return within(screen.getByRole("dialog", { name: /time entry/i }))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(NOW)
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })))
  Element.prototype.scrollIntoView = vi.fn()
  window.history.replaceState(null, "", "/test/toggl")
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

describe("after a sheet closes", () => {
  test("no layer is there while the sheet is open", async () => {
    await openFirstRowSheet()
    expect(shield()).toBeNull()
  })

  test("a layer takes the second tap, then goes away", async () => {
    const sheet = await openFirstRowSheet()
    fireEvent.click(sheet.getByRole("button", { name: "Done" }))
    expect(screen.queryByRole("dialog", { name: /time entry/i })).toBeNull()
    expect(shield()).not.toBeNull()
    await waitFor(() => expect(shield()).toBeNull(), { timeout: 2000 })
  })
})
