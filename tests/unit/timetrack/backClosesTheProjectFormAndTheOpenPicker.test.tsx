// @vitest-environment jsdom
/**
 * BACK CLOSES THE PROJECT FORM, AND A PICKER OPEN IN THE ENTRY SHEET, ONE STEP AT A TIME
 * (time-log fixes, batch 3, finds t4-r1-19 and u2-r2-02).
 *
 * The project form was not a history step: Back threw it away and left
 * Projects too. A picker (project, tags) inside the entry sheet was not one
 * either: the first Back changed only the address and the picker stayed open,
 * the next left the Time Log. Now one Back closes just the form, or just the
 * picker, and the next one the sheet.
 */

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { STORAGE_KEY } from "@/src/timetrack/config"

import { baseState, entry } from "./helpers"

const NOW = new Date(2026, 7, 10, 12, 0, 0, 0)

async function open() {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), media: query, addEventListener: () => {}, removeEventListener: () => {} }))
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(baseState({ entries: [entry(1, "2026-08-10", "08:00", "09:00", { description: "Email" })] })),
  )
  render(<TogglLab />)
  await screen.findByRole("navigation", { name: "Sections" })
}

async function back() {
  await act(async () => {
    const stepped = new Promise((resolve) => window.addEventListener("popstate", resolve, { once: true }))
    window.history.back()
    await stepped
  })
}

function goToProjects() {
  fireEvent.click(screen.getByRole("button", { name: "Settings and more" }))
  fireEvent.click(within(screen.getByRole("dialog", { name: "Settings and more" })).getByRole("button", { name: "Projects" }))
}

const sheet = () => screen.queryByRole("dialog", { name: /time entry/i })
const projectForm = () => screen.queryByRole("dialog", { name: "New project" })
const listOpen = () => document.querySelector("[data-dropdown-panel]") !== null
const tagsOpen = () => within(sheet()!).getByRole("button", { name: /Add tags/ }).getAttribute("aria-expanded") === "true"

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

describe("Back on the Projects page", () => {
  test("with the new-project form open closes the form and stays on Projects", async () => {
    await open()
    goToProjects()
    expect(window.location.search).toBe("?view=projects")
    fireEvent.click(screen.getByRole("button", { name: /New project/ }))
    expect(projectForm()).not.toBeNull()

    await back()
    expect(projectForm(), "the form is still open").toBeNull()
    expect(window.location.search, "Back left Projects too").toBe("?view=projects")
    expect(screen.getByRole("button", { name: /New project/ })).toBeTruthy()
  })

  test("with the form closed by Cancel, the next Back is not spent twice", async () => {
    await open()
    goToProjects()
    fireEvent.click(screen.getByRole("button", { name: /New project/ }))
    fireEvent.click(within(projectForm()!).getByRole("button", { name: "Cancel" }))
    expect(window.location.search).toBe("?view=projects")
    // the form's own history step is taken back, on the browser's schedule
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100))
    })
    await back()
    expect(window.location.search, "a Back after Cancel should leave Projects").not.toBe("?view=projects")
  })
})

describe("Back in the entry sheet", () => {
  test("with the project list open closes only the list; the next Back closes the sheet", async () => {
    await open()
    fireEvent.click(screen.getByText("Email"))
    fireEvent.click(within(sheet()!).getByRole("button", { name: /Alpha/ }))
    expect(listOpen(), "the project list did not open").toBe(true)

    await back()
    expect(sheet(), "the first Back closed the whole sheet").not.toBeNull()
    expect(listOpen(), "the project list is still open after Back").toBe(false)

    await back()
    expect(sheet()).toBeNull()
  })

  test("with the tag list open closes only the list; the next Back closes the sheet", async () => {
    await open()
    fireEvent.click(screen.getByText("Email"))
    fireEvent.click(within(sheet()!).getByRole("button", { name: /Add tags/ }))
    expect(tagsOpen()).toBe(true)

    await back()
    expect(sheet(), "the first Back closed the whole sheet").not.toBeNull()
    expect(tagsOpen(), "the tag list is still open after Back").toBe(false)

    await back()
    expect(sheet()).toBeNull()
  })

  test("with the project and task picker (from the ⋮ menu) open closes only the picker", async () => {
    await open()
    fireEvent.click(screen.getByText("Email"))
    fireEvent.click(within(sheet()!).getByRole("button", { name: "More options" }))
    fireEvent.click(within(document.querySelector("[data-dropdown-panel]") as HTMLElement).getByRole("button", { name: "Project and task…" }))
    expect(screen.getAllByPlaceholderText(/project/i).length, "the picker did not open").toBeGreaterThan(0)

    await back()
    expect(sheet(), "the first Back closed the whole sheet").not.toBeNull()
    expect(screen.queryAllByPlaceholderText(/find or create a project|search projects/i)).toHaveLength(0)
  })
})
