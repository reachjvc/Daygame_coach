// @vitest-environment jsdom

/**
 * The iPhone app today has none of Android's native parts (lock-screen timer,
 * widget, notifications). The pages that use them must do nothing and say
 * nothing wrong there: no request, no error, no wrong advice. In Capacitor an
 * unbuilt part answers `isPluginAvailable` with false, and its stand-in throws
 * on any call.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// AppTimerNotice refreshes the page after a Stop from the lock screen, so it needs a router.
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }))
import { act, cleanup, render } from "@testing-library/react"
import { AppTimerNotice } from "@/src/native/AppTimerNotice"
import { APP_UA_MARK } from "@/src/native/appMode"
import { pushSupport } from "@/src/notifications/pushClient"

const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"

function iphone(inApp: boolean) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`${IPHONE_UA}${inApp ? ` ${APP_UA_MARK}` : ""}`)
}

/** Capacitor on an iPhone app that lacks every part: asking is fine, any call throws. */
function capacitorWithoutParts() {
  const stand = () =>
    new Proxy(
      {},
      {
        get: () => () => {
          throw new Error("plugin is not implemented on ios")
        },
      },
    )
  ;(window as unknown as { Capacitor: unknown }).Capacitor = { isPluginAvailable: () => false, Plugins: new Proxy({}, { get: stand }) }
}

const unhandled = vi.fn()

beforeEach(() => {
  process.on("unhandledRejection", unhandled)
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })))
})

afterEach(() => {
  process.off("unhandledRejection", unhandled)
  unhandled.mockReset()
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  delete (window as unknown as { Capacitor?: unknown; __quitWidgetRun?: unknown }).Capacitor
  delete (window as unknown as { __quitWidgetRun?: unknown }).__quitWidgetRun
})

describe("on the iPhone app, without Android's native parts", () => {
  it("the lock-screen timer makes no request and calls nothing", async () => {
    iphone(true)
    capacitorWithoutParts()
    render(<AppTimerNotice />)
    await act(async () => {
      await Promise.resolve()
    })
    expect(fetch).not.toHaveBeenCalled()
    expect(unhandled).not.toHaveBeenCalled()
  })

  it("the widget's script makes no request and calls nothing", async () => {
    iphone(true)
    capacitorWithoutParts()
    const script = readFileSync(join(__dirname, "../../../public/app-widget.js"), "utf8")
    expect(() => new Function(script)()).not.toThrow()
    await Promise.resolve()
    expect(fetch).not.toHaveBeenCalled()
    expect((window as unknown as { __quitWidgetRun?: unknown }).__quitWidgetRun).toBeUndefined()
  })

  it("notifications are not offered, and the app is not told to add itself to the Home Screen", () => {
    iphone(true)
    capacitorWithoutParts()
    expect(pushSupport()).toBe("unsupported")
  })

  it("Safari on the same iPhone still gets the Home Screen steps", () => {
    iphone(false)
    expect(pushSupport()).toBe("needs-install")
  })
})
