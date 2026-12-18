// @vitest-environment jsdom

/**
 * Every call from the site to the phone app's native parts is safe where the
 * part does not exist: on the website, in an older app and on the iPhone (whose
 * parts are built later than Android's). Plans/app.md, "Old apps on people's
 * phones".
 */
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { nativePart } from "@/src/native/nativePart"
import { APP_UA_MARK } from "@/src/native/appMode"

const ROOT = join(__dirname, "../../..")

function sources(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path, pattern)
    return pattern.test(name) ? [path] : []
  })
}

/** Code only: comments do not count. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1")
}

const SITE_FILES = [
  ...["app", "components", "src"].flatMap((d) => sources(join(ROOT, d), /\.(ts|tsx)$/)),
  ...sources(join(ROOT, "public"), /\.(js|html)$/),
].filter((f) => !relative(ROOT, f).startsWith("public/vendor"))

describe("the site's code that touches the app's native parts", () => {
  const touching = SITE_FILES.filter((f) => /\.Plugins\b|window\.Capacitor|\bCapacitor\./.test(code(readFileSync(f, "utf8"))))

  it("finds the files it is meant to guard (so this test cannot pass by looking at nothing)", () => {
    const names = touching.map((f) => relative(ROOT, f))
    expect(names).toContain("src/native/nativePart.ts")
    expect(names).toContain("public/app-widget.js")
  })

  it("asks isPluginAvailable in every such file", () => {
    const unguarded = touching.filter((f) => !/isPluginAvailable/.test(code(readFileSync(f, "utf8")))).map((f) => relative(ROOT, f))
    expect(unguarded).toEqual([])
  })

  it("never registers a part itself (a part the phone lacks would then throw on its first call)", () => {
    const registering = SITE_FILES.filter((f) => /\bregisterPlugin\s*\(/.test(code(readFileSync(f, "utf8")))).map((f) => relative(ROOT, f))
    expect(registering).toEqual([])
  })
})

describe("nativePart", () => {
  afterEach(() => {
    delete (window as unknown as { Capacitor?: unknown }).Capacitor
    vi.restoreAllMocks()
  })

  function page(inApp: boolean, capacitor?: unknown) {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 Test${inApp ? ` ${APP_UA_MARK}` : ""}`)
    if (capacitor !== undefined) (window as unknown as { Capacitor: unknown }).Capacitor = capacitor
  }

  it("gives the part where the app says it has it", () => {
    const part = { status: () => {} }
    page(true, { isPluginAvailable: (n: string) => n === "AppLock", Plugins: { AppLock: part } })
    expect(nativePart("AppLock")).toBe(part)
  })

  it("gives nothing on the website, even if a Capacitor object is there", () => {
    page(false, { isPluginAvailable: () => true, Plugins: { AppLock: {} } })
    expect(nativePart("AppLock")).toBeUndefined()
  })

  it("gives nothing in the app when there is no Capacitor object at all", () => {
    page(true)
    expect(nativePart("AppLock")).toBeUndefined()
  })

  it("gives nothing on the iPhone for a part it lacks, and never reads that part (Capacitor's stand-in would throw)", () => {
    const read = vi.fn(() => {
      throw new Error("AppLock plugin is not implemented on ios")
    })
    page(true, { isPluginAvailable: () => false, Plugins: new Proxy({}, { get: read }) })
    expect(nativePart("AppLock")).toBeUndefined()
    expect(read).not.toHaveBeenCalled()
  })

  it("gives nothing when the app's own answer throws", () => {
    page(true, {
      isPluginAvailable: () => {
        throw new Error("bridge not ready")
      },
    })
    expect(nativePart("AppLock")).toBeUndefined()
  })
})
