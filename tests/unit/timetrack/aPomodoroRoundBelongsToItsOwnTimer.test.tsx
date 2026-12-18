// @vitest-environment jsdom
/**
 * A POMODORO ROUND BELONGS TO ONE TIMER AND ENDS WHEN IT WAS MEANT TO.
 *
 * The 2 Dec phone test (Plans/time-log-fixes.md, batch 2) found five faults:
 *   v3-r3-01  a locked phone saved a 25-minute round as hours of work;
 *   v3-r3-02  the countdown restarted from "now" each time the page opened;
 *   t1-r1-04  Start on the Pomodoro tab switched Pomodoro on for every later
 *             timer, and a round stopped timers it had not started;
 *   v3-r3-04  the round's end made no sound and "No" to the question was ignored;
 *   t1-r1-06  Start made a nameless timer.
 * Each test proves one of them. Time is frozen (`Date` only); the page is told
 * it woke by the same event a phone gives when it unlocks.
 */

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { BACKGROUND_KEY, STORAGE_KEY } from "@/src/timetrack/config"
import { startTimer, stopTimer } from "@/src/timetrack/timetrackService"
import type { TimeEntry, TimetrackState } from "@/src/timetrack/types"

import { baseState } from "./helpers"

const LAB = "/test/toggl"
/** A Tuesday afternoon, 15:00 */
const NOW = new Date(2026, 10, 3, 15, 0, 0, 0)
const at = (hour: number, minute: number, second = 0) => new Date(2026, 10, 3, hour, minute, second, 0)

const POMODORO = { enabled: true, workMinutes: 25, breakMinutes: 5, autoContinue: false, notify: false }

function stored(): TimetrackState {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY)!) as TimetrackState
}

const entryNamed = (description: string): TimeEntry => {
  const found = stored().entries.find((e) => e.description === description)
  if (!found) throw new Error(`no entry named ${description} in the saved workspace`)
  return found
}

function runningFrom(state: TimetrackState, description: string, startedAt: Date): TimetrackState {
  return startTimer(state, { description, projectId: null, taskId: null, tagIds: [], billable: false }, startedAt.toISOString()).state
}

function asPhone() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("max-width"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

async function open(copy: TimetrackState) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(copy))
  const view = render(<TogglLab />)
  await screen.findByRole("navigation", { name: "Sections" })
  await settle()
  return view
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
}

/** the phone is unlocked at `when`: the page reads the clock again */
async function wakeAt(when: Date) {
  vi.setSystemTime(when)
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"))
    window.dispatchEvent(new Event("focus"))
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
}

const header = () => screen.getByRole("heading", { name: "Time Log" }).closest("header")?.textContent ?? ""

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(NOW)
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })))
  Element.prototype.scrollIntoView = vi.fn()
  window.history.replaceState(null, "", LAB)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

describe("a round that ended while nobody was looking (v3-r3-01)", () => {
  test("stops the timer where the round ended, not when the phone was unlocked", async () => {
    await open(runningFrom(baseState({ pomodoro: POMODORO }), "writing", NOW))
    expect(header()).toContain("Focus 0:25:00")

    await wakeAt(at(18, 0)) // three hours later

    expect(new Date(entryNamed("writing").stop!).getTime()).toBe(at(15, 25).getTime())
  })

  test("says it stopped at the end of the round and that he was away", async () => {
    await open(runningFrom(baseState({ pomodoro: POMODORO }), "writing", NOW))
    await wakeAt(at(18, 0))
    expect(screen.getByText(/you were away/i).textContent).toMatch(/15:25/)
  })

  test("the break counts from where the round ended, so an old break is over", async () => {
    await open(runningFrom(baseState({ pomodoro: POMODORO }), "writing", NOW))
    await wakeAt(at(18, 0))
    expect(header(), "a fresh 5-minute break began at wake-up").not.toContain("Break")
  })

  test("a round that ends on time stops at its planned minute", async () => {
    await open(runningFrom(baseState({ pomodoro: POMODORO }), "writing", NOW))
    await wakeAt(at(15, 25, 1))
    expect(new Date(entryNamed("writing").stop!).getTime()).toBe(at(15, 25).getTime())
  })

  test("buzzes the phone when the round ends", async () => {
    const vibrate = vi.fn(() => true)
    vi.stubGlobal("navigator", { ...navigator, vibrate })
    await open(runningFrom(baseState({ pomodoro: { ...POMODORO, notify: true } }), "writing", NOW))
    await wakeAt(at(15, 25, 1))
    expect(vibrate).toHaveBeenCalled()
  })
})

describe("the countdown follows the timer's own start (v3-r3-02)", () => {
  test("a timer started ten minutes before the page opened has 15 minutes left", async () => {
    await open(runningFrom(baseState({ pomodoro: POMODORO }), "writing", at(14, 50)))
    expect(header()).toContain("Focus 0:15:00")
  })

  test("a timer already older than the focus length gets no round at all", async () => {
    await open(runningFrom(baseState({ pomodoro: POMODORO }), "long job", at(12, 0)))
    expect(header()).not.toContain("Focus")
    await wakeAt(at(15, 30))
    expect(entryNamed("long job").stop, "an old timer was cut by a round it never had").toBeNull()
  })
})

describe("a round only stops the timer it started (t1-r1-04)", () => {
  test("a timer started during a break is not swapped when the break ends", async () => {
    const withBothEntries = runningFrom(
      stopTimer(runningFrom(baseState({ pomodoro: { ...POMODORO, autoContinue: true } }), "focus work", at(14, 25)), at(14, 50).toISOString()).state,
      "plain timer",
      at(14, 58),
    )
    const lastId = withBothEntries.entries.find((e) => e.description === "focus work")!.id
    window.localStorage.setItem(
      BACKGROUND_KEY,
      JSON.stringify({ pomodoro: { phase: "break", endsAt: at(15, 0, 30).getTime(), cycles: 1, workEntryId: lastId, lastEntryId: lastId } }),
    )
    await open(withBothEntries)

    await wakeAt(at(15, 1))

    const plain = entryNamed("plain timer")
    expect(plain.stop, "the break's end stopped the timer he started himself").toBeNull()
    expect(stored().entries.filter((e) => e.stop === null)).toHaveLength(1)
  })

  test("Start on the Pomodoro tab does not switch Use Pomodoro on for every later timer", async () => {
    asPhone()
    await open(baseState())
    fireEvent.click(screen.getByRole("tab", { name: /Pomodoro/ }))
    fireEvent.click(screen.getByRole("button", { name: /^Start$/ }))
    await settle()
    expect(stored().pomodoro.enabled).toBe(false)
  })

  test("Start on the Pomodoro tab still starts a round for that timer", async () => {
    asPhone()
    await open(baseState())
    fireEvent.click(screen.getByRole("tab", { name: /Pomodoro/ }))
    fireEvent.click(screen.getByRole("button", { name: /^Start$/ }))
    await settle()
    expect(screen.getByText("Focus")).toBeTruthy()
  })

  test("a timer he starts from the list during a hand-started round is not cut by it", async () => {
    asPhone()
    await open(baseState({ entries: [{ ...runningFrom(baseState(), "old", at(9, 0)).entries[0], stop: at(9, 30).toISOString(), duration: 1800 }] }))
    fireEvent.click(screen.getByRole("tab", { name: /Pomodoro/ }))
    fireEvent.click(screen.getByRole("button", { name: /^Start$/ }))
    await settle()
    fireEvent.click(screen.getByRole("tab", { name: /List view/ }))
    fireEvent.click(screen.getAllByRole("button", { name: "Continue this entry" })[0])
    await settle()

    await wakeAt(at(15, 30))

    expect(stored().entries.filter((e) => e.stop === null), "the round stopped a timer it did not start").toHaveLength(1)
  })
})

describe("asking for permission to ping (v3-r3-04)", () => {
  test("when the phone refuses, the switch says so instead of staying quietly on", async () => {
    asPhone()
    vi.stubGlobal("Notification", Object.assign(function () {}, { permission: "denied", requestPermission: async () => "denied" }))
    await open(baseState({ pomodoro: { ...POMODORO, enabled: false, notify: true } }))
    fireEvent.click(screen.getByRole("tab", { name: /Pomodoro/ }))
    expect(screen.getByText(/blocked in your phone/i)).toBeTruthy()
  })
})

describe("the name box on the Pomodoro tab (t1-r1-06)", () => {
  test("what he types there is the name of the timer Start begins", async () => {
    asPhone()
    await open(baseState())
    fireEvent.click(screen.getByRole("tab", { name: /Pomodoro/ }))
    fireEvent.change(screen.getByPlaceholderText(/what are you working on/i), { target: { value: "Write the report" } })
    fireEvent.click(screen.getByRole("button", { name: /^Start$/ }))
    await settle()
    expect(stored().entries.some((e) => e.stop === null && e.description === "Write the report")).toBe(true)
  })
})
