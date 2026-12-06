// @vitest-environment jsdom
/**
 * THE RUNNING-TIMER CHIP LOADS ITS CODE AFTER THE PAGE SETTLES. With no signal
 * that load fails, and a failed load must leave the page exactly as it was: no
 * chip, no error screen (found by the offline Time Log tests on the first CI run).
 */

import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

// a module that cannot be read: what a dynamic import does with no signal
vi.mock("@/src/timetrack/components/TimerOnOtherPages", () => ({
  get TimerOnOtherPages(): never {
    throw new Error("Failed to fetch dynamically imported module")
  },
}))

import { SHOW_AFTER_SETTLING_MS, TimerOnOtherPagesLater } from "@/src/timetrack/components/TimerOnOtherPagesLater"

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test("when the chip's code cannot be loaded, the page around it still stands", async () => {
  render(
    <div>
      <p>the page</p>
      <TimerOnOtherPagesLater active />
    </div>,
  )
  await act(async () => {
    await vi.advanceTimersByTimeAsync(SHOW_AFTER_SETTLING_MS + 50)
    await vi.dynamicImportSettled()
  })
  expect(screen.getByText("the page")).toBeInTheDocument()
})
