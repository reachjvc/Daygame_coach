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
    { jsName: "AppLock", swift: `${IOS}/App/AppLockPlugin.swift`, java: `${JAVA}/AppLockPlugin.java` },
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

  it("registers every part with the app's screen", () => {
    const screen = read(`${IOS}/App/AppBridgeViewController.swift`)
    expect(screen).toContain("registerPluginInstance(QuitWidgetPlugin())")
    expect(screen).toContain("registerPluginInstance(TimerNoticePlugin())")
    expect(screen).toContain("registerPluginInstance(AppLockPlugin())")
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
    for (const file of ["QuitDays.swift", "QuitViews.swift", "TimerActivityAttributes.swift", "TimerRules.swift"]) {
      const inSources = project.match(new RegExp(`${file} in Sources \\*/ = \\{isa = PBXBuildFile`, "g")) ?? []
      expect(inSources.length, file).toBe(2)
    }
  })

  it("targets iPhone only for version 1.0 (an iPad build would need its own store screenshots)", () => {
    const families = [...project.matchAll(/TARGETED_DEVICE_FAMILY = ([^;]+);/g)].map((m) => m[1])
    expect(families.length).toBe(4)
    expect(new Set(families)).toEqual(new Set(["1"]))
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

describe("the Stop button of the iPhone's lock-screen timer", () => {
  const rules = read(`${IOS}/QuitShared/Sources/QuitShared/TimerRules.swift`)
  const plugin = read(`${IOS}/App/TimerNoticePlugin.swift`)

  it("opens the app with a link whose name the app is registered for", () => {
    const scheme = /static let scheme = "(\w+)"/.exec(rules)?.[1]
    expect(read(`${IOS}/App/Info.plist`)).toContain(`<string>${scheme}</string>`)
    expect(scheme).toBe("tenkdaysclub")
  })

  it("is drawn on the lock screen and in the Dynamic Island, with the activity's own secret", () => {
    const activity = read(`${IOS}/QuitWidget/TimerLiveActivity.swift`)
    expect(activity.match(/TimerRules\.stopURL\(token: context\.attributes\.stopToken\)/g)?.length).toBe(2)
    expect(read(`${IOS}/QuitShared/Sources/QuitShared/QuitViews.swift`)).toContain("Link(destination: url)")
  })

  it("is handled before any other link, and only with a running activity's secret", () => {
    expect(read(`${IOS}/App/AppBridgeViewController.swift`)).toContain("TimerNoticePlugin.handleStopLink(url)")
    expect(plugin).toContain("TimerRules.accepts(given, among: secrets)")
  })

  it("hands the page the tap's time once, as Android does", () => {
    expect(plugin).toContain("Self.stopTappedAt = nil")
    expect(plugin).toContain('call.resolve(["tappedAt": tapped])')
    expect(plugin).toContain('notifyListeners("stopRequested"')
  })

  it("never puts the timer's name on the lock screen, Stop button or not", () => {
    const views = read(`${IOS}/QuitShared/Sources/QuitShared/QuitViews.swift`)
    expect(views.slice(views.indexOf("struct TimerStopLink"))).not.toMatch(/title/i)
  })
})

describe("the iPhone's 8-hour limit on a Live Activity", () => {
  const plugin = read(`${IOS}/App/TimerNoticePlugin.swift`)

  it("gives every activity a stale time, so a clock nobody renewed is not shown", () => {
    expect(plugin).toContain("staleDate: TimerRules.staleDate(requestedAt: requestedAt)")
    expect(read(`${IOS}/QuitWidget/TimerLiveActivity.swift`)).toContain("isStale: context.isStale")
  })

  it("renews an old activity when the app comes to the front and every 10 minutes in front", () => {
    expect(plugin).toContain("UIApplication.didBecomeActiveNotification")
    expect(plugin).toContain("withTimeInterval: 600")
    expect(plugin).toContain("TimerRules.needsRenewal(requestedAt:")
  })
})

