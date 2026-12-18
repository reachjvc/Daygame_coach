// @vitest-environment jsdom

/**
 * The app lock switch in You > Profile (src/settings/components/AppLockRow.tsx,
 * Plans/app.md step 8). The lock itself is the app's native part; these check
 * the page's side against a stand-in for it: the switch shows only when the app
 * says it can, and what the user does reaches the app.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { AppLockRow } from "@/src/settings/components/AppLockRow"
import { APP_UA_MARK } from "@/src/native/appMode"
import type { AppLockStatus } from "@/src/native/appLock"

let status: AppLockStatus
const enable = vi.fn()
const disable = vi.fn()

function asApp(inApp: boolean) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 Test${inApp ? ` ${APP_UA_MARK}` : ""}`)
}

function appHasLock(has: boolean) {
  ;(window as unknown as { Capacitor: unknown }).Capacitor = {
    isPluginAvailable: (name: string) => has && name === "AppLock",
    Plugins: { AppLock: { status: async () => status, enable, disable } },
  }
}

/** Lets the page's question to the app be answered. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

beforeEach(() => {
  status = { available: true, reason: "ok", enabled: false }
  enable.mockReset().mockResolvedValue({ enabled: true })
  disable.mockReset().mockResolvedValue({ enabled: false })
  asApp(true)
  appHasLock(true)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  delete (window as unknown as { Capacitor?: unknown }).Capacitor
})

describe("the app lock switch is shown only when the app can do it", () => {
  it("shows, off, when the app has the lock and the phone can ask for its unlock", async () => {
    render(<AppLockRow />)
    const toggle = await screen.findByRole("switch")
    expect(toggle.getAttribute("aria-checked")).toBe("false")
  })

  it("shows nothing on the website", async () => {
    asApp(false)
    render(<AppLockRow />)
    await settle()
    expect(screen.queryByRole("switch")).toBeNull()
  })

  it("shows nothing in an older app that has no lock", async () => {
    appHasLock(false)
    render(<AppLockRow />)
    await settle()
    expect(screen.queryByRole("switch")).toBeNull()
  })

  it("shows nothing on a phone that cannot do it at all", async () => {
    status = { available: false, reason: "unsupported", enabled: false }
    render(<AppLockRow />)
    await settle()
    expect(screen.queryByRole("switch")).toBeNull()
  })

  it("says plainly that the phone has no screen lock, and keeps the switch off and unusable", async () => {
    status = { available: false, reason: "no-lock", enabled: false }
    render(<AppLockRow />)
    expect(await screen.findByTestId("app-lock-no-lock")).toBeTruthy()
    const toggle = screen.getByRole("switch")
    expect(toggle.getAttribute("aria-checked")).toBe("false")
    expect(toggle.hasAttribute("disabled")).toBe(true)
  })
})

describe("what the user does reaches the app", () => {
  it("turning the switch on asks the app to turn the lock on, and shows it on", async () => {
    render(<AppLockRow />)
    fireEvent.click(await screen.findByRole("switch"))
    await waitFor(() => expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true"))
    expect(enable).toHaveBeenCalledTimes(1)
    expect(disable).not.toHaveBeenCalled()
  })

  it("stays off, with a plain note, when the user cancels the phone's unlock", async () => {
    enable.mockResolvedValue({ enabled: false })
    render(<AppLockRow />)
    fireEvent.click(await screen.findByRole("switch"))
    expect(await screen.findByRole("status")).toBeTruthy()
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false")
  })

  it("stays on, with a plain note, when the user cancels the unlock for turning it off", async () => {
    status = { available: true, reason: "ok", enabled: true }
    disable.mockResolvedValue({ enabled: true })
    render(<AppLockRow />)
    fireEvent.click(await screen.findByRole("switch"))
    expect(await screen.findByRole("status")).toBeTruthy()
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true")
  })

  it("turning it off asks the app to turn the lock off", async () => {
    status = { available: true, reason: "ok", enabled: true }
    render(<AppLockRow />)
    const toggle = await screen.findByRole("switch")
    expect(toggle.getAttribute("aria-checked")).toBe("true")
    fireEvent.click(toggle)
    await waitFor(() => expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false"))
    expect(disable).toHaveBeenCalledTimes(1)
  })

  it("lets a user whose phone lock was removed turn the lock off", async () => {
    status = { available: false, reason: "no-lock", enabled: true }
    render(<AppLockRow />)
    const toggle = await screen.findByRole("switch")
    expect(toggle.hasAttribute("disabled")).toBe(false)
  })
})
