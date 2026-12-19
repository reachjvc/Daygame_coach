// @vitest-environment jsdom

/**
 * "Please update" for an app older than the site allows (src/native/AppUpdateGate.tsx,
 * Plans/app.md drift rule 5). Checked against a stand-in for the app's own "App" part.
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render, screen } from "@testing-library/react"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { AppUpdateGate } from "@/src/native/AppUpdateGate"
import { APP_UA_MARK } from "@/src/native/appMode"
import { MIN_APP_BUILD, PLAY_STORE_URL, isBelowMinimum } from "@/src/native/appVersion"

function asApp(inApp: boolean) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 Test${inApp ? ` ${APP_UA_MARK}` : ""}`)
}
function appBuild(getInfo: () => Promise<{ build?: string | number }>) {
  ;(window as unknown as { Capacitor: unknown }).Capacitor = { isPluginAvailable: (n: string) => n === "App", Plugins: { App: { getInfo } } }
}
async function settle() {
  await act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  })
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  delete (window as unknown as { Capacitor?: unknown }).Capacitor
})

describe("Please update", () => {
  it("shows, with a store link, when the app's build is below the minimum", async () => {
    asApp(true)
    appBuild(async () => ({ build: String(MIN_APP_BUILD - 1) }))
    render(<AppUpdateGate />)
    await settle()
    expect(screen.getByText("Please update")).toBeTruthy()
    expect(screen.getByRole("link").getAttribute("href")).toBe(PLAY_STORE_URL)
  })

  it("stays away for an app at the minimum", async () => {
    asApp(true)
    appBuild(async () => ({ build: String(MIN_APP_BUILD) }))
    render(<AppUpdateGate />)
    await settle()
    expect(screen.queryByText("Please update")).toBeNull()
  })

  it("never shows on the website, even if something answers with an old build", async () => {
    asApp(false)
    appBuild(async () => ({ build: "1" }))
    render(<AppUpdateGate />)
    await settle()
    expect(screen.queryByText("Please update")).toBeNull()
  })

  it("never shows when the build number is unknown", async () => {
    asApp(true)
    appBuild(async () => ({}))
    render(<AppUpdateGate />)
    await settle()
    expect(screen.queryByText("Please update")).toBeNull()
  })

  it("never shows when the app cannot tell its build", async () => {
    asApp(true)
    appBuild(async () => {
      throw new Error("not implemented")
    })
    render(<AppUpdateGate />)
    await settle()
    expect(screen.queryByText("Please update")).toBeNull()
  })

  it("never shows in an app that has no App part", async () => {
    asApp(true)
    ;(window as unknown as { Capacitor: unknown }).Capacitor = { isPluginAvailable: () => false, Plugins: {} }
    render(<AppUpdateGate />)
    await settle()
    expect(screen.queryByText("Please update")).toBeNull()
  })
})

describe("the build number check", () => {
  it("reads a number or a string of digits, and nothing else", () => {
    expect(isBelowMinimum(1, 2)).toBe(true)
    expect(isBelowMinimum("1", 2)).toBe(true)
    expect(isBelowMinimum(2, 2)).toBe(false)
    expect(isBelowMinimum("10", 2)).toBe(false)
    for (const unknown of [undefined, null, "", "abc", NaN, {}]) expect(isBelowMinimum(unknown, 2)).toBe(false)
  })

  it("the minimum is never above the build the repo ships, so no current app is locked out", () => {
    const gradle = readFileSync(join(__dirname, "../../../mobile/android/app/build.gradle"), "utf8")
    const shipped = Number(/versionCode\s+(\d+)/.exec(gradle)?.[1])
    expect(MIN_APP_BUILD).toBeLessThanOrEqual(shipped)
  })

  it("the iPhone build number is not below the minimum either, or the iPhone app would show Please update with a Play Store link", () => {
    const project = readFileSync(join(__dirname, "../../../mobile/ios/App/App.xcodeproj/project.pbxproj"), "utf8")
    const builds = [...project.matchAll(/CURRENT_PROJECT_VERSION = (\d+);/g)].map((m) => Number(m[1]))
    expect(builds.length).toBeGreaterThan(0)
    for (const build of builds) expect(build).toBeGreaterThanOrEqual(MIN_APP_BUILD)
  })
})
