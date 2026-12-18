// @vitest-environment jsdom

/**
 * The Stop button in the app's lock-screen timer (src/native/AppTimerNotice.tsx,
 * src/native/stopFromNotice.ts; Plans/app.md step 7). The app hands the page the
 * tap; each test is one promise about what the page then does with the account.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render } from "@testing-library/react"
import { AppTimerNotice } from "@/src/native/AppTimerNotice"
import { APP_UA_MARK } from "@/src/native/appMode"
import { stopFromNotice, TAP_VALID_FOR_MS } from "@/src/native/stopFromNotice"

const refresh = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }))

const START = "2026-12-11T14:29:00.000Z"
const NOW = Date.parse("2026-12-11T15:00:00.000Z")
const running = { timer: { id: "t1", startedAt: START, description: "Deep work" } }

let runningAnswer: unknown
let stopStatus: number
let tap: { tappedAt?: number }
let nudge: (() => void) | undefined
const show = vi.fn(async () => {})
const hide = vi.fn(async () => {})
const takeStopRequest = vi.fn(async () => tap)
const stopCalls = () => (fetch as ReturnType<typeof vi.fn>).mock.calls.filter(([url]) => url === "/api/timetrack/stop")

async function settle() {
  await act(async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve()
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 Test ${APP_UA_MARK}`)
  runningAnswer = running
  stopStatus = 200
  tap = {}
  nudge = undefined
  show.mockClear()
  refresh.mockClear()
  hide.mockClear()
  takeStopRequest.mockClear()
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/timetrack/stop") return new Response("{}", { status: stopStatus })
      return new Response(JSON.stringify(runningAnswer), { status: 200 })
    }),
  )
  ;(window as unknown as { Capacitor: unknown }).Capacitor = {
    isPluginAvailable: (name: string) => name === "TimerNotice",
    Plugins: {
      TimerNotice: {
        show,
        hide,
        takeStopRequest,
        addListener: async (_event: string, handler: () => void) => {
          nudge = handler
          return { remove: async () => {} }
        },
      },
    },
  }
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  delete (window as unknown as { Capacitor?: unknown }).Capacitor
})

describe("Stop in the lock-screen timer", () => {
  it("sends one stop for the running timer, stamped with the tap's time, then removes the notice", async () => {
    tap = { tappedAt: NOW - 20_000 }
    render(<AppTimerNotice />)
    await settle()
    expect(stopCalls()).toHaveLength(1)
    const body = JSON.parse(String(stopCalls()[0][1].body))
    expect(body).toMatchObject({ entryId: "t1", at: new Date(NOW - 20_000).toISOString() })
    expect(hide).toHaveBeenCalledTimes(1)
  })

  it("tells the screen in front that the timer is stopped", async () => {
    const focused = vi.fn()
    window.addEventListener("focus", focused)
    tap = { tappedAt: NOW - 1_000 }
    render(<AppTimerNotice />)
    await settle()
    window.removeEventListener("focus", focused)
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(focused).toHaveBeenCalledTimes(1)
  })

  it("sends nothing when no timer runs", async () => {
    runningAnswer = { timer: null }
    tap = { tappedAt: NOW - 1_000 }
    render(<AppTimerNotice />)
    await settle()
    expect(stopCalls()).toHaveLength(0)
  })

  it("sends nothing when Stop was not tapped", async () => {
    render(<AppTimerNotice />)
    await settle()
    expect(stopCalls()).toHaveLength(0)
    expect(show).toHaveBeenCalledTimes(1)
  })

  it("stops once even when the page checks again", async () => {
    tap = { tappedAt: NOW - 1_000 }
    render(<AppTimerNotice />)
    await settle()
    tap = {}
    await act(async () => {
      vi.advanceTimersByTime(30_000)
    })
    await settle()
    expect(stopCalls()).toHaveLength(1)
  })

  it("keeps the tap when the server is down and sends it, with the same time, on the next check", async () => {
    stopStatus = 503
    tap = { tappedAt: NOW - 2_000 }
    render(<AppTimerNotice />)
    await settle()
    expect(hide).not.toHaveBeenCalled()
    tap = {}
    stopStatus = 200
    await act(async () => {
      vi.advanceTimersByTime(15_000)
    })
    await settle()
    expect(stopCalls()).toHaveLength(2)
    expect(JSON.parse(String(stopCalls()[1][1].body)).at).toBe(new Date(NOW - 2_000).toISOString())
    expect(hide).toHaveBeenCalledTimes(1)
  })

  it("acts at once when the app, already open, says Stop was tapped", async () => {
    render(<AppTimerNotice />)
    await settle()
    expect(stopCalls()).toHaveLength(0)
    tap = { tappedAt: NOW }
    await act(async () => nudge?.())
    await settle()
    expect(stopCalls()).toHaveLength(1)
  })
})

describe("the stop request itself", () => {
  it("drops a tap older than five minutes", async () => {
    const send = vi.fn()
    const outcome = await stopFromNotice(NOW - TAP_VALID_FOR_MS - 1, { id: "t1" }, NOW, send)
    expect(outcome).toBe("nothing-to-stop")
    expect(send).not.toHaveBeenCalled()
  })

  it("treats 'already stopped' as done", async () => {
    const send = vi.fn(async () => new Response("{}", { status: 409 }))
    expect(await stopFromNotice(NOW - 1_000, { id: "t1" }, NOW, send as unknown as typeof fetch)).toBe("done")
  })
})
