// @vitest-environment jsdom

/**
 * The widget's script is added inside the phone app only (src/native/AppQuitWidget.tsx).
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render } from "@testing-library/react"
import { AppQuitWidget } from "@/src/native/AppQuitWidget"
import { APP_UA_MARK } from "@/src/native/appMode"

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }))

const scripts = () => Array.from(document.head.querySelectorAll("script")).filter((s) => s.src.endsWith("/app-widget.js"))

afterEach(() => {
  cleanup()
  document.head.querySelectorAll("script").forEach((s) => s.remove())
  delete (window as unknown as { __quitWidgetRun?: unknown }).__quitWidgetRun
  vi.restoreAllMocks()
})

describe("the widget's script", () => {
  it("is loaded inside the app", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 ${APP_UA_MARK}`)
    render(<AppQuitWidget />)
    expect(scripts()).toHaveLength(1)
  })

  it("is not loaded on the website", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 Test")
    render(<AppQuitWidget />)
    expect(scripts()).toHaveLength(0)
  })

  it("is not added a second time: the loaded one is asked to look again", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 ${APP_UA_MARK}`)
    const again = vi.fn()
    ;(window as unknown as { __quitWidgetRun: () => void }).__quitWidgetRun = again
    render(<AppQuitWidget />)
    expect(scripts()).toHaveLength(0)
    expect(again).toHaveBeenCalledTimes(1)
  })
})
