import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = join(__dirname, "../../..")
const manifest = readFileSync(join(ROOT, "mobile/android/app/src/main/AndroidManifest.xml"), "utf8").replace(/<!--[\s\S]*?-->/g, "")

/** Every component tag (activity, receiver, service, provider) with its attributes, as written in the manifest. */
function components(): { tag: string; name: string; exported: string | null }[] {
  return [...manifest.matchAll(/<(activity|receiver|service|provider)\b([^>]*)>/g)].map((m) => ({
    tag: m[1]!,
    name: /android:name="([^"]+)"/.exec(m[2]!)?.[1] ?? "?",
    exported: /android:exported="([^"]+)"/.exec(m[2]!)?.[1] ?? null,
  }))
}

/**
 * What other apps on the phone can reach (Android security review, 2026-12-18).
 * The one door is the app's own screen; everything else answers only to the
 * phone itself or to this app.
 */
describe("the Android app's doors", () => {
  it("opens exactly one component to other apps: the app's screen", () => {
    const open = components()
      .filter((c) => c.exported === "true")
      .map((c) => c.name)
    expect(open).toEqual([".MainActivity"])
  })

  it("states exported on every component, so a later change never leaves it to a default", () => {
    expect(components().filter((c) => c.exported === null)).toEqual([])
  })

  it("keeps the home-screen widget closed to other apps", () => {
    expect(components().find((c) => c.name === ".QuitWidgetProvider")?.exported).toBe("false")
  })
})

describe("what the Android app lets leave the phone", () => {
  it("does not copy its private data into a Google backup or a phone-to-phone transfer", () => {
    expect(manifest).toMatch(/android:allowBackup="false"/)
  })

  it("never allows plain http for every address, and is never marked debuggable", () => {
    expect(manifest).not.toMatch(/usesCleartextTraffic="true"/)
    expect(manifest).not.toMatch(/android:debuggable="true"/)
  })
})

describe("what the Android app asks the phone for", () => {
  it("takes out the exact-alarm permission the notifications plugin brings, which Google Play allows only alarm and calendar apps", () => {
    expect(manifest).toMatch(/<uses-permission android:name="android\.permission\.SCHEDULE_EXACT_ALARM" tools:node="remove" \/>/)
  })
})
