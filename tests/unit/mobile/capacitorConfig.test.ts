import { readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"

const ROOT = join(__dirname, "../../..")
const read = (path: string) => readFileSync(join(ROOT, path), "utf8")

/**
 * A store build of the phone app opens the live site over https.
 * A test build may point at a dev server through CAP_SERVER_URL; if that ever
 * leaked into the default, Apple rejects the app and users see a dead address
 * (capacitor.config.ts, Plans/app.md).
 */
describe("phone app settings", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it("opens the live site over https when no test address is set", async () => {
    vi.stubEnv("CAP_SERVER_URL", "")
    const { default: config, LIVE_APP_URL } = await import("@/capacitor.config")
    expect(config.server?.url).toBe(LIVE_APP_URL)
    expect(LIVE_APP_URL).toBe("https://10kdaysclub.com")
    expect(config.server?.cleartext).toBe(false)
  })

  it("never lets a test address into the iPhone build's own settings file", async () => {
    // mobile/ios/App/App/capacitor.config.json is written by `cap sync` and is not committed;
    // the committed iPhone files must not name a dev server either.
    for (const file of ["mobile/ios/App/App/Info.plist", "mobile/ios/App/App.xcodeproj/project.pbxproj"]) {
      expect(read(file), file).not.toMatch(/localhost|127\.0\.0\.1|10\.0\.2\.2|NSAllowsArbitraryLoads/)
    }
  })

  it("marks the app in the browser name on both phones", async () => {
    vi.stubEnv("CAP_SERVER_URL", "")
    const { default: config } = await import("@/capacitor.config")
    const { APP_UA_MARK } = await import("@/src/native/appMode")
    // One top-level setting: Capacitor applies it on Android and on iPhone alike.
    expect(config.appendUserAgent).toBe(APP_UA_MARK)
  })

  it("keeps the app id the same on both phones (the stores know the app by it)", async () => {
    const { default: config } = await import("@/capacitor.config")
    expect(config.appId).toBe("com.tenkdaysclub.app")
    const project = read("mobile/ios/App/App.xcodeproj/project.pbxproj")
    const ids = [...project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)].map((m) => m[1])
    expect(ids.length).toBeGreaterThan(0)
    // The app itself carries the id; its widget part must start with it (Apple's rule for extensions).
    expect(ids).toContain(config.appId)
    for (const id of ids) expect(id === config.appId || id.startsWith(`${config.appId}.`), id).toBe(true)
  })

  it("lets the page run under the notch so the site's own safe-area padding is the only one", async () => {
    const { default: config } = await import("@/capacitor.config")
    expect(config.ios?.contentInset).toBe("never")
  })

  it("shows the dark background from the first frame on iPhone", async () => {
    expect(read("mobile/ios/App/App/Info.plist")).toMatch(/<key>UIUserInterfaceStyle<\/key>\s*<string>Dark<\/string>/)
    expect(read("mobile/ios/App/App/Base.lproj/LaunchScreen.storyboard")).not.toContain("systemBackgroundColor")
  })

  it("points the iPhone plugin packages inside this repository, not at one person's folder", () => {
    // `cap sync` run through a linked node_modules once wrote paths that climb out of the repo.
    const packageFile = read("mobile/ios/App/CapApp-SPM/Package.swift")
    const paths = [...packageFile.matchAll(/path: "([^"]+)"/g)].map((m) => m[1])
    expect(paths.length).toBeGreaterThan(0)
    for (const p of paths) expect(p, p).toMatch(/^(symlinks\/|(\.\.\/){4}node_modules\/@capacitor\/)/)
  })
})
