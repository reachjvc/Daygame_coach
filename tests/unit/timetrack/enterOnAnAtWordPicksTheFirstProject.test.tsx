// @vitest-environment jsdom
/**
 * ENTER ON "@gym" PICKS GYM, NOT "NO PROJECT" (time-log fixes, batch 3, find y3-r6-02).
 *
 * On the phone sheet's name box the inline list opens with "No Project" as its
 * first row, and Enter took the first row: typing "@gym" and pressing Enter
 * erased the words after the @ and set no project at all. A tap on the "Gym"
 * row worked. Enter now takes the first real match; with no match it takes
 * nothing and leaves the words alone.
 */

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { STORAGE_KEY } from "@/src/timetrack/config"

import { baseState } from "./helpers"

const NOW = new Date(2026, 7, 10, 12, 0, 0, 0)

async function openManualSheet() {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), media: query, addEventListener: () => {}, removeEventListener: () => {} }))
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(baseState()))
  render(<TogglLab />)
  await screen.findByRole("navigation", { name: "Sections" })
  fireEvent.click(screen.getByRole("button", { name: "Add a past time entry" }))
  return within(screen.getByRole("dialog", { name: "New time entry" }))
}

/** what the name box holds after typing `text`, the way a keyboard leaves the caret at the end */
function type(box: HTMLInputElement, text: string) {
  fireEvent.change(box, { target: { value: text, selectionStart: text.length } })
  fireEvent.keyUp(box, { key: text.at(-1) })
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

describe("Enter on an @word", () => {
  test("picks the first project that matches and takes the @word out of the name", async () => {
    const sheet = await openManualSheet()
    const box = sheet.getByPlaceholderText("I’ve worked on…") as HTMLInputElement
    type(box, "Call @Alp")
    fireEvent.keyDown(box, { key: "Enter" })
    expect(box.value).toBe("Call")
    expect(sheet.getByRole("button", { name: /Alpha/ })).toBeTruthy()
  })

  test("with no project matching, leaves the words alone and sets no project", async () => {
    const sheet = await openManualSheet()
    const box = sheet.getByPlaceholderText("I’ve worked on…") as HTMLInputElement
    type(box, "Call @zzz")
    fireEvent.keyDown(box, { key: "Enter" })
    expect(box.value).toBe("Call @zzz")
    expect(sheet.getByRole("button", { name: /Add a project/ })).toBeTruthy()
  })

  test("with only @ typed, Enter still means No Project", async () => {
    const sheet = await openManualSheet()
    const box = sheet.getByPlaceholderText("I’ve worked on…") as HTMLInputElement
    type(box, "Call @Alp")
    fireEvent.keyDown(box, { key: "Enter" })
    type(box, "Call @")
    fireEvent.keyDown(box, { key: "Enter" })
    expect(box.value).toBe("Call")
    expect(sheet.getByRole("button", { name: /Add a project/ })).toBeTruthy()
  })
})
