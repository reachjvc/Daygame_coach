// @vitest-environment jsdom
/**
 * A PRESS ON START OR CREATE WHILE THE @ LIST IS OPEN STILL HITS START OR CREATE
 * (time-log fixes, batch 3, find y3-r6-01).
 *
 * On the phone the @ and # lists are drawn inside the sheet. A press anywhere
 * outside the name box folded the list the moment the finger went down, the
 * sheet dropped about 67 px under the finger, and the tap ended on the dim
 * area above it: nothing started and "Discard changes?" opened. The list now
 * folds once the tap is over.
 */

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { STORAGE_KEY } from "@/src/timetrack/config"
import type { TimetrackState } from "@/src/timetrack/types"

import { baseState } from "./helpers"

const NOW = new Date(2026, 7, 10, 12, 0, 0, 0)
const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY)!) as TimetrackState
const panel = () => document.querySelector("[data-dropdown-panel]")

async function openSheet(opener: { name: string }) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), media: query, addEventListener: () => {}, removeEventListener: () => {} }))
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(baseState()))
  render(<TogglLab />)
  await screen.findByRole("navigation", { name: "Sections" })
  fireEvent.click(screen.getByRole("button", { name: opener.name }))
  return within(screen.getByRole("dialog", { name: /time entry/i }))
}

function type(box: HTMLInputElement, text: string) {
  fireEvent.change(box, { target: { value: text, selectionStart: text.length } })
  fireEvent.keyUp(box, { key: text.at(-1) })
}

/** one finger: down, up, then the click the browser makes of it */
function tap(button: HTMLElement) {
  fireEvent.pointerDown(button)
  fireEvent.pointerUp(button)
  fireEvent.click(button)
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

describe("the list is open and the finger goes down on the sheet's button", () => {
  test("the list is still there while the finger is down, so the sheet does not move", async () => {
    const sheet = await openSheet({ name: "Add a past time entry" })
    type(sheet.getByPlaceholderText("I’ve worked on…") as HTMLInputElement, "Call @Al")
    expect(panel()).not.toBeNull()
    fireEvent.pointerDown(sheet.getByRole("button", { name: "Create" }))
    expect(panel()).not.toBeNull()
  })

  test("the tap saves the entry in one go", async () => {
    const sheet = await openSheet({ name: "Add a past time entry" })
    type(sheet.getByPlaceholderText("I’ve worked on…") as HTMLInputElement, "Call @Al")
    tap(sheet.getByRole("button", { name: "Create" }))
    expect(stored().entries.some((e) => e.description === "Call @Al" || e.description === "Call")).toBe(true)
    expect(screen.queryByRole("alertdialog", { name: "Discard changes?" })).toBeNull()
  })

  test("a tap on the page outside the sheet still folds the list once the tap is over", async () => {
    const sheet = await openSheet({ name: "Add a past time entry" })
    type(sheet.getByPlaceholderText("I’ve worked on…") as HTMLInputElement, "Call @Al")
    tap(document.body)
    expect(panel()).toBeNull()
  })
})
