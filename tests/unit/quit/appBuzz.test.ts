// @vitest-environment jsdom

/**
 * THE SMALL BUZZ AT THE QUIT TOOL'S KEY MOMENTS (public/app-buzz.js, Plans/app.md
 * step 8): it only looks at the page's saved answers, buzzes inside the phone
 * app when the app has the part, and never on the website.
 */
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { APP_UA_MARK } from "@/src/native/appMode"

const SCRIPT = path.join(process.cwd(), "public", "app-buzz.js")
const { changes, dayNumber, milestone } = createRequire(import.meta.url)(SCRIPT) as {
  changes: (before: object | null, after: object | null) => string[]
  dayNumber: (start: unknown, today: string) => number | null
  milestone: (start: unknown, today: string, done: object | null) => { buzz: boolean; done: { start: string; days: number[] } | null }
}

describe("what changed in the saved answers", () => {
  it("a craving ridden out is a strong buzz", () => {
    expect(changes({ crav: 2 }, { crav: 3 })).toEqual(["strong"])
  })

  it("a slip saved (the slip screen, then the saved screen) is a light buzz", () => {
    expect(changes({ at: "slip" }, { at: "slipdone" })).toEqual(["light"])
  })

  it("opening the saved-slip screen from somewhere else is not a slip", () => {
    expect(changes({ at: "menu" }, { at: "slipdone" })).toEqual([])
  })

  it("the first look is only a starting point, and a lower or equal count is nothing", () => {
    expect(changes(null, { crav: 9, at: "slipdone" })).toEqual([])
    expect(changes({ crav: 3 }, { crav: 3 })).toEqual([])
    expect(changes({ crav: 3 }, { crav: 0 })).toEqual([])
  })
})

describe("the day number", () => {
  it("counts the start day as day 1", () => {
    expect(dayNumber("2026-12-01", "2026-12-01")).toBe(1)
    expect(dayNumber("2026-12-01", "2026-12-08")).toBe(8)
  })

  it("is nothing for no start, a made-up day, or a start still ahead", () => {
    expect(dayNumber("", "2026-12-01")).toBeNull()
    expect(dayNumber("2026-02-31", "2026-12-01")).toBeNull()
    expect(dayNumber("2026-12-05", "2026-12-01")).toBeNull()
  })
})

describe("the milestone days", () => {
  it("buzz on day 7, and only once", () => {
    const first = milestone("2026-12-01", "2026-12-07", null)
    expect(first.buzz).toBe(true)
    expect(milestone("2026-12-01", "2026-12-07", first.done).buzz).toBe(false)
  })

  it("do not buzz on an ordinary day", () => {
    expect(milestone("2026-12-01", "2026-12-06", null).buzz).toBe(false)
  })

  it("start over with a new start day", () => {
    const old = { start: "2026-11-01", days: [7] }
    expect(milestone("2026-12-01", "2026-12-07", old).buzz).toBe(true)
  })
})

describe("in the page", () => {
  const buzz = vi.fn(async () => {})
  let answers: string | null

  function asApp(inApp: boolean, hasPart: boolean) {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(`Mozilla/5.0 Test${inApp ? ` ${APP_UA_MARK}` : ""}`)
    ;(window as unknown as { Capacitor: unknown }).Capacitor = {
      isPluginAvailable: (name: string) => hasPart && name === "Buzz",
      Plugins: { Buzz: { buzz } },
    }
    vi.spyOn(Storage.prototype, "getItem").mockImplementation((k: string) => (k === "qf4" ? answers : null))
  }
  const load = () => new Function(readFileSync(SCRIPT, "utf8"))()

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 19, 10, 0, 0))
    answers = JSON.stringify({ crav: 1, at: "hub", start: "2026-12-01" })
  })
  afterEach(() => {
    buzz.mockClear()
    vi.useRealTimers()
    vi.restoreAllMocks()
    delete (window as unknown as { Capacitor?: unknown; __quitBuzzOn?: unknown }).Capacitor
    delete (window as unknown as { __quitBuzzOn?: unknown }).__quitBuzzOn
  })

  it("buzzes strongly when a craving is ridden out", () => {
    asApp(true, true)
    load()
    answers = JSON.stringify({ crav: 2, at: "sosmore", start: "2026-12-01" })
    vi.advanceTimersByTime(600)
    expect(buzz).toHaveBeenCalledWith({ kind: "strong" })
  })

  it("does not replay an old craving when the page opens", () => {
    asApp(true, true)
    load()
    vi.advanceTimersByTime(2000)
    expect(buzz).not.toHaveBeenCalled()
  })

  it("does nothing on the website", () => {
    asApp(false, true)
    load()
    answers = JSON.stringify({ crav: 2, start: "2026-12-01" })
    vi.advanceTimersByTime(2000)
    expect(buzz).not.toHaveBeenCalled()
  })

  it("does nothing in an app without the part", () => {
    asApp(true, false)
    expect(() => load()).not.toThrow()
    answers = JSON.stringify({ crav: 2, start: "2026-12-01" })
    vi.advanceTimersByTime(2000)
    expect(buzz).not.toHaveBeenCalled()
  })
})

describe("where the site loads the script", () => {
  it("the quit page carries the script tag, so a rebuild that drops it fails here", () => {
    const html = readFileSync(path.join(process.cwd(), "public", "quit-tool.html"), "utf8")
    expect(html).toContain('<script src="/app-buzz.js" defer></script>')
  })
})
