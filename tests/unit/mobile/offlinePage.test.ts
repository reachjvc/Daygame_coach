// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ROUTES } from "@/src/shared/routes"

/**
 * The no-internet page of the phone app (mobile/www/offline.html, shown through
 * capacitor.config.ts `errorPath`). Besides "Try again" it offers the Time Log,
 * which the site's service worker (public/sw.js) can open without internet.
 */
const HTML = readFileSync(join(__dirname, "../../../mobile/www/offline.html"), "utf8")
const TRIED = "timelog-tried-at"

/**
 * The page replaces the whole document, <head> and <body> included. Testing
 * Library's `screen` is bound to the body that existed when it was first
 * imported, and with `isolate: false` every later file in this worker shares that
 * document: left replaced, their `screen` looks at a body nothing renders into
 * ("Unable to find ..." on an empty `<body>`). These two are put back after each test.
 */
const originalHead = document.head
const originalBody = document.body

/** Draws the page and runs its script, as the app's WebView does. */
function openPage() {
  document.documentElement.innerHTML = HTML.replace(/<script>[\s\S]*<\/script>/, "")
  const script = /<script>([\s\S]*)<\/script>/.exec(HTML)?.[1]
  if (!script) throw new Error("offline.html has no script")
  new Function(script)()
}

const note = () => document.getElementById("timelog-note") as HTMLElement
const timelogButton = () => document.getElementById("timelog") as HTMLButtonElement

describe("no-internet page: Time Log", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-18T20:00:00Z"))
    localStorage.clear()
    // The page polls the site; no answer is needed here.
    vi.stubGlobal("fetch", () => new Promise(() => {}))
  })
  afterEach(() => {
    document.documentElement.replaceChildren(originalHead, originalBody)
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it("offers a button that goes to the Time Log's address", () => {
    openPage()
    expect(timelogButton().textContent).toBe("Open Time Log")
    expect(timelogButton().getAttribute("data-path")).toBe(ROUTES.time)
  })

  it("stays quiet about the Time Log when it was not just tried", () => {
    openPage()
    expect(note().hidden).toBe(true)
  })

  it("remembers the try, so a page shown again right after can explain", () => {
    openPage()
    timelogButton().click()
    expect(localStorage.getItem(TRIED)).toBe(String(Date.now()))
  })

  it("explains that the Time Log is not saved yet when the app lands back here within seconds of the try", () => {
    localStorage.setItem(TRIED, String(Date.now() - 3000))
    openPage()
    expect(note().hidden).toBe(false)
    expect(note().textContent).toContain("not saved on this phone yet")
  })

  it("does not blame an old try", () => {
    localStorage.setItem(TRIED, String(Date.now() - 60_000))
    openPage()
    expect(note().hidden).toBe(true)
  })

  it("uses a try only once", () => {
    localStorage.setItem(TRIED, String(Date.now() - 3000))
    openPage()
    expect(localStorage.getItem(TRIED)).toBeNull()
  })
})
