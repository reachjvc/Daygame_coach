import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = join(__dirname, "../../..")
const read = (path: string) => readFileSync(join(ROOT, path), "utf8")
const IOS = "mobile/ios/App"
const JAVA = "mobile/android/app/src/main/java/com/tenkdaysclub/app"

/**
 * The iPhone's widget and lock-screen timer are written in Swift, but the site
 * talks to them with the SAME calls as on Android (public/app-widget.js,
 * src/native/AppTimerNotice.tsx). These checks keep the two phones from
 * drifting apart in the places where one forgotten word breaks a feature
 * silently. The day maths and the faces are checked by `swift test`
 * (mobile/ios/App/QuitShared, run by .github/workflows/ios-build.yml).
 */
describe("iPhone native parts answer to the same names as Android", () => {
  const pairs = [
    { jsName: "QuitWidget", swift: `${IOS}/App/QuitWidgetPlugin.swift`, java: `${JAVA}/QuitWidgetPlugin.java` },
    { jsName: "TimerNotice", swift: `${IOS}/App/TimerNoticePlugin.swift`, java: `${JAVA}/TimerNoticePlugin.java` },
  ]

  it.each(pairs)("$jsName has the same plugin name", ({ jsName, swift, java }) => {
    expect(read(swift)).toContain(`jsName = "${jsName}"`)
    expect(read(java)).toContain(`name = "${jsName}"`)
  })

  it.each(pairs)("$jsName offers every call Android offers", ({ swift, java }) => {
    const androidCalls = [...read(java).matchAll(/@PluginMethod\s+public void (\w+)\(/g)].map((m) => m[1])
    expect(androidCalls.length).toBeGreaterThan(0)
    const iosSource = read(swift)
    for (const call of androidCalls) expect(iosSource, call).toContain(`CAPPluginMethod(name: "${call}"`)
  })

  it("registers both parts with the app's screen", () => {
    const screen = read(`${IOS}/App/AppBridgeViewController.swift`)
    expect(screen).toContain("registerPluginInstance(QuitWidgetPlugin())")
    expect(screen).toContain("registerPluginInstance(TimerNoticePlugin())")
    expect(read(`${IOS}/App/CapacitorView.swift`)).toContain("AppBridgeViewController()")
  })
})

describe("the widget part of the iPhone app", () => {
  const project = read(`${IOS}/App.xcodeproj/project.pbxproj`)

  it("shares one App Group name between the code and both entitlement files", () => {
    const group = /static let id = "([^"]+)"/.exec(read(`${IOS}/QuitShared/Sources/QuitShared/QuitDays.swift`))?.[1]
    expect(group).toMatch(/^group\.com\.tenkdaysclub\./)
    for (const file of [`${IOS}/App/App.entitlements`, `${IOS}/QuitWidget/QuitWidget.entitlements`]) {
      expect(read(file), file).toContain(`<string>${group}</string>`)
    }
    expect(project).toContain("CODE_SIGN_ENTITLEMENTS = App/App.entitlements;")
    expect(project).toContain("CODE_SIGN_ENTITLEMENTS = QuitWidget/QuitWidget.entitlements;")
  })

  it("compiles the shared files into the app and into the widget", () => {
    for (const file of ["QuitDays.swift", "QuitViews.swift", "TimerActivityAttributes.swift"]) {
      const inSources = project.match(new RegExp(`${file} in Sources \\*/ = \\{isa = PBXBuildFile`, "g")) ?? []
      expect(inSources.length, file).toBe(2)
    }
  })

  it("carries the widget part inside the app", () => {
    expect(project).toContain("com.apple.product-type.app-extension")
    expect(project).toContain("QuitWidgetExtension.appex in Embed Foundation Extensions")
  })

  it("lets the app start Live Activities", () => {
    expect(read(`${IOS}/App/Info.plist`)).toMatch(/<key>NSSupportsLiveActivities<\/key>\s*<true\/>/)
  })

  it("opens the quit page from a tap on the widget, with the same link the app listens for", () => {
    const link = /URL\(string: "(\w+):\/\/(\w+)"\)/.exec(read(`${IOS}/QuitWidget/QuitDayWidget.swift`))
    expect(link?.slice(1)).toEqual(["tenkdaysclub", "quit"])
    expect(read(`${IOS}/App/Info.plist`)).toContain("<string>tenkdaysclub</string>")
    const screen = read(`${IOS}/App/AppBridgeViewController.swift`)
    expect(screen).toContain('url.scheme == "tenkdaysclub", url.host == "quit"')
    expect(screen).toContain('waitingPath = "/quit"')
    expect(read(`${IOS}/App/App.swift`)).toContain("AppBridgeViewController.open(url)")
  })

  it("never draws the timer's name on the lock screen", () => {
    const views = read(`${IOS}/QuitShared/Sources/QuitShared/QuitViews.swift`)
    const lockScreen = views.slice(views.indexOf("struct TimerLockScreenView"))
    expect(lockScreen).not.toMatch(/title/i)
  })
})
