// @vitest-environment jsdom

/**
 * THE LOCK-SCREEN TIMER GOES WHEN THE SESSION GOES (Plans/app.md, step 7).
 *
 * The notice is kept in step with the account by AppTimerNotice, which only
 * runs on signed-in pages. Log Out and Delete my account land on signed-out
 * pages, where nothing would take the notice down: it kept counting a person's
 * timer (its name too) on the phone after they had left, for the next person.
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { LogOutButton } from "@/components/LogOutButton"
import { DeleteAccountCard } from "@/src/account/components/DeleteAccountCard"
import { APP_UA_MARK } from "@/src/native/appMode"

vi.mock("@/src/db/signOutRequest", () => ({ signOut: vi.fn(async () => ({ ok: true })) }))

const hide = vi.fn(async () => {})
const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))

beforeEach(() => {
  vi.useFakeTimers()
  hide.mockClear()
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 Test ${APP_UA_MARK}`)
  ;(window as unknown as { Capacitor: unknown }).Capacitor = {
    isPluginAvailable: (name: string) => name === "TimerNotice",
    Plugins: { TimerNotice: { hide } },
  }
  vi.stubGlobal("caches", { keys: async () => [], delete: async () => true })
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ deleted: true }), { status: 200 })))
  Object.defineProperty(window, "location", { configurable: true, value: { ...window.location, replace: vi.fn() } })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  delete (window as unknown as { Capacitor?: unknown }).Capacitor
})

describe("the lock-screen timer when the person leaves", () => {
  test("Log Out takes it down", async () => {
    render(<LogOutButton>{({ onClick }) => <button onClick={onClick}>Log Out</button>}</LogOutButton>)
    fireEvent.click(screen.getByRole("button", { name: "Log Out" }))
    await wait(200)
    expect(hide).toHaveBeenCalledTimes(1)
  })

  test("Delete my account takes it down", async () => {
    render(<DeleteAccountCard paying={false} />)
    fireEvent.click(screen.getByTestId("delete-account-open"))
    fireEvent.change(screen.getByTestId("delete-account-word"), { target: { value: "DELETE" } })
    fireEvent.click(screen.getByTestId("delete-account-confirm"))
    await wait(200)
    expect(hide).toHaveBeenCalledTimes(1)
  })

  test("a failed delete leaves it up: the timer is still running", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "no" }), { status: 500 })))
    render(<DeleteAccountCard paying={false} />)
    fireEvent.click(screen.getByTestId("delete-account-open"))
    fireEvent.change(screen.getByTestId("delete-account-word"), { target: { value: "DELETE" } })
    fireEvent.click(screen.getByTestId("delete-account-confirm"))
    await wait(200)
    expect(hide).not.toHaveBeenCalled()
  })
})
