// @vitest-environment jsdom
/**
 * THE RUNNING TIMER IS SEEN FROM EVERY PAGE OF THE APP, NOT ONLY THE TIME LOG.
 *
 * The owner (2026-12-06): "i also want to see the time running on the browser
 * page, if i am on another page". Every signed-in page shows the account's
 * running timer, its name and a clock counting from the account's start, and
 * the browser tab says it too. The Time Log draws its own, so it is not drawn
 * twice there.
 */

import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest"

import { AppFrame } from "@/components/AppFrame"
import { ROUTES } from "@/src/shared/routes"
import { SHOW_AFTER_SETTLING_MS } from "@/src/timetrack/components/TimerOnOtherPagesLater"

let path: string = ROUTES.dashboard
vi.mock("next/navigation", () => ({ usePathname: () => path, useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/src/db/signOutRequest", () => ({ signOut: vi.fn() }))

const NOON = new Date(2026, 7, 10, 12, 0, 0)
const startedMinutesAgo = (minutes: number) => new Date(NOON.getTime() - minutes * 60_000).toISOString()

let answer: { readAt: number; timer: { id: string; startedAt: string; description: string; projectName: string | null } | null } | "signed-out" = { readAt: NOON.getTime(), timer: null }
let asked = 0

const timerStarted = (minutesAgo: number, description = "Gym") => ({ readAt: Date.now(), timer: { id: "t1", startedAt: startedMinutesAgo(minutesAgo), description, projectName: null } })

/** Let the page's first questions to the account be answered */
async function settle() {
  await act(async () => {
    // the chip's code loads once the page has settled, then it asks the account
    await vi.advanceTimersByTimeAsync(SHOW_AFTER_SETTLING_MS + 50)
    await vi.dynamicImportSettled()
    await vi.advanceTimersByTimeAsync(50)
  })
}

// the chip's code is loaded on demand; load it once up front so the first test is not waiting on the disk
beforeAll(async () => {
  await import("@/src/timetrack/components/TimerOnOtherPages")
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOON)
  path = ROUTES.dashboard
  asked = 0
  answer = { readAt: NOON.getTime(), timer: null }
  document.title = "Home · 10K Days Club"
  window.localStorage.clear()
  vi.stubGlobal("fetch", async (url: string) => {
    if (!String(url).startsWith("/api/timetrack/running")) throw new Error(`unexpected request ${url}`)
    asked += 1
    if (answer === "signed-out") return new Response("{}", { status: 401 })
    return new Response(JSON.stringify(answer), { status: 200, headers: { "content-type": "application/json", date: new Date(Date.now()).toUTCString() } })
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
})

const frame = () =>
  render(
    <AppFrame>
      <p>the page</p>
    </AppFrame>,
  )

test("a running timer is shown on another page with its name and a clock from the account's start", async () => {
  answer = timerStarted(25)
  frame()
  await settle()
  const pill = screen.getByTestId("running-timer-pill")
  expect(pill).toHaveTextContent("Gym")
  expect(pill).toHaveTextContent("0:25:00")
})

test("the clock moves on every second", async () => {
  answer = timerStarted(25)
  frame()
  await settle()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3_000)
  })
  expect(screen.getByTestId("running-timer-pill")).toHaveTextContent("0:25:03")
})

test("it leads to the Time Log", async () => {
  answer = timerStarted(25)
  frame()
  await settle()
  expect(screen.getByTestId("running-timer-pill").closest("a")).toHaveAttribute("href", ROUTES.time)
})

test("nothing is drawn when no timer runs", async () => {
  frame()
  await settle()
  expect(screen.queryByTestId("running-timer-pill")).toBeNull()
})

test("nothing is drawn on the Time Log, which has its own, and the account is not asked", async () => {
  path = ROUTES.time
  answer = timerStarted(25)
  frame()
  await settle()
  expect(screen.queryByTestId("running-timer-pill")).toBeNull()
  expect(asked).toBe(0)
})

test("the browser tab says the clock and the name", async () => {
  answer = timerStarted(25)
  frame()
  await settle()
  expect(document.title).toBe("0:25:00 · Gym")
})

test("the tab goes back to the page's own title when the timer stops elsewhere", async () => {
  answer = timerStarted(25)
  frame()
  await settle()
  answer = { readAt: Date.now(), timer: null }
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"))
    await vi.advanceTimersByTimeAsync(50)
  })
  expect(document.title).toBe("Home · 10K Days Club")
  expect(screen.queryByTestId("running-timer-pill")).toBeNull()
})

test("a timer started on the other device shows up within a minute without any tap", async () => {
  frame()
  await settle()
  answer = timerStarted(1, "Shopping")
  await act(async () => {
    await vi.advanceTimersByTimeAsync(61_000)
  })
  expect(screen.getByTestId("running-timer-pill")).toHaveTextContent("Shopping")
})

test("signed out: nothing drawn, and the account is not asked again", async () => {
  answer = "signed-out"
  frame()
  await settle()
  const before = asked
  await act(async () => {
    await vi.advanceTimersByTimeAsync(180_000)
  })
  expect(screen.queryByTestId("running-timer-pill")).toBeNull()
  expect(asked).toBe(before)
})
