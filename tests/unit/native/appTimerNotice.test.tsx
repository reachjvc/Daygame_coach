// @vitest-environment jsdom

/**
 * The running timer on the phone's lock screen (src/native/AppTimerNotice.tsx,
 * Plans/app.md step 7). The page keeps the app's notification in step with the
 * account's timer; these check that against a stand-in for the app.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render } from "@testing-library/react"
import { AppTimerNotice } from "@/src/native/AppTimerNotice"
import { APP_UA_MARK } from "@/src/native/appMode"

const refresh = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }))

const START = "2026-12-11T14:29:00.000Z"
const running = { timer: { id: "t1", startedAt: START, description: "Deep work" } }
const stopped = { timer: null }

let answer: unknown
const show = vi.fn(async () => {})
const hide = vi.fn(async () => {})

function asApp(inApp: boolean) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 Test${inApp ? ` ${APP_UA_MARK}` : ""}`)
}

/** Lets the page's check (a fetch, then a call to the app) finish. */
async function settle() {
  await act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  answer = running
  show.mockReset().mockResolvedValue(undefined)
  hide.mockReset().mockResolvedValue(undefined)
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(answer), { status: 200 })))
  ;(window as unknown as { Capacitor: unknown }).Capacitor = {
    isPluginAvailable: (name: string) => name === "TimerNotice",
    Plugins: { TimerNotice: { show, hide } },
  }
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  delete (window as unknown as { Capacitor?: unknown }).Capacitor
})

describe("the running timer on the lock screen", () => {
  it("shows the account's running timer, counted from its start", async () => {
    asApp(true)
    render(<AppTimerNotice />)
    await settle()
    expect(show).toHaveBeenCalledWith({ startedAt: Date.parse(START), title: "Deep work" })
  })

  it("removes it once the timer is stopped", async () => {
    asApp(true)
    render(<AppTimerNotice />)
    await settle()
    answer = stopped
    await act(async () => {
      vi.advanceTimersByTime(15_000)
    })
    await settle()
    expect(hide).toHaveBeenCalledTimes(1)
  })

  it("stops asking after the user says no to notifications", async () => {
    asApp(true)
    show.mockRejectedValue(new Error("notifications not allowed"))
    answer = running
    render(<AppTimerNotice />)
    await settle()
    await act(async () => {
      vi.advanceTimersByTime(60_000)
    })
    await settle()
    expect(show).toHaveBeenCalledTimes(1)
  })

  it("does nothing on the website", async () => {
    asApp(false)
    render(<AppTimerNotice />)
    await settle()
    expect(fetch).not.toHaveBeenCalled()
    expect(show).not.toHaveBeenCalled()
  })
})
