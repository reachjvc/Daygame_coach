// @vitest-environment jsdom

/**
 * The small buzz on key taps (src/native/buzz.ts, Plans/app.md step 8):
 * only inside the phone app, and only when the app has the part.
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import { buzz } from "@/src/native/buzz"
import { APP_UA_MARK } from "@/src/native/appMode"

const plugin = vi.fn(async () => {})

function asApp(inApp: boolean) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 Test${inApp ? ` ${APP_UA_MARK}` : ""}`)
}
function withApp(has: boolean) {
  ;(window as unknown as { Capacitor: unknown }).Capacitor = {
    isPluginAvailable: (name: string) => has && name === "Buzz",
    Plugins: { Buzz: { buzz: plugin } },
  }
}

afterEach(() => {
  plugin.mockClear()
  vi.restoreAllMocks()
  delete (window as unknown as { Capacitor?: unknown }).Capacitor
})

describe("the buzz", () => {
  it("asks the app for the kind of buzz named", () => {
    asApp(true)
    withApp(true)
    buzz("strong")
    expect(plugin).toHaveBeenCalledWith({ kind: "strong" })
  })

  it("does nothing on the website", () => {
    asApp(false)
    withApp(true)
    buzz("light")
    expect(plugin).not.toHaveBeenCalled()
  })

  it("does nothing, and does not fail, in an app without the part", () => {
    asApp(true)
    withApp(false)
    expect(() => buzz("light")).not.toThrow()
    expect(plugin).not.toHaveBeenCalled()
  })

  it("does not fail when the app's buzz fails", async () => {
    asApp(true)
    withApp(true)
    plugin.mockRejectedValueOnce(new Error("no"))
    expect(() => buzz("light")).not.toThrow()
    await Promise.resolve()
  })
})
