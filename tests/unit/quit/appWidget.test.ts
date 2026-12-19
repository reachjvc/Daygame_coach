/**
 * THE HOME-SCREEN WIDGET, THE SITE'S SIDE (public/app-widget.js, Plans/app.md
 * step 8): it hands the app the day the user started quitting, and nothing when
 * there is none. The app's own side (counting) is tested in QuitDaysTest.java.
 */
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { describe, expect, it, vi } from "vitest"

type Env = {
  plugin: { setStart: (v: { start: string | null }) => Promise<void> }
  path: string
  read: () => string | null
  get: () => Promise<{ ok: boolean; json: () => Promise<unknown> }>
}
const { startOf, sync } = createRequire(import.meta.url)(path.join(process.cwd(), "public", "app-widget.js")) as {
  startOf: (saved: string) => string | null
  sync: (env: Env, localOnly?: boolean) => Promise<string | null | undefined>
}

const page = (fields: object) => JSON.stringify({ add: "nicotine", ...fields })
const serverWith = (answers: Record<string, string> | null) => async () => ({ ok: true, json: async () => ({ account: "a", answers, savedAt: null }) })

function env(over: Partial<Env>) {
  const setStart = vi.fn(async () => {})
  const e: Env = { plugin: { setStart }, path: "/dashboard", read: () => null, get: serverWith(null), ...over }
  return { e, setStart }
}

describe("the day found in the page's saved answers", () => {
  it("is the day 1 the user tapped", () => {
    expect(startOf(page({ start: "2026-12-01" }))).toBe("2026-12-01")
  })

  it("is nothing before the user has tapped (an empty start)", () => {
    expect(startOf(page({ start: "", when: "own", dateOwn: "2026-12-30" }))).toBeNull()
  })

  it("is nothing for a planned date that was not started", () => {
    expect(startOf(page({ when: "own", dateOwn: "2026-12-30" }))).toBeNull()
  })

  it("is nothing for a day that does not exist", () => {
    expect(startOf(page({ start: "2026-02-30" }))).toBeNull()
  })

  it("is nothing for text that is not the page's answers", () => {
    expect(startOf("not json")).toBeNull()
  })
})

describe("what the widget is told", () => {
  it("on the quit pages: the day in the browser's own copy, without asking the server", async () => {
    const get = vi.fn(serverWith(null))
    const { e, setStart } = env({ path: "/quit", read: () => page({ start: "2026-12-01" }), get })
    await sync(e)
    expect(setStart).toHaveBeenCalledWith({ start: "2026-12-01" })
    expect(get).not.toHaveBeenCalled()
  })

  it("on other pages: the day in the account's saved answers", async () => {
    const { e, setStart } = env({ get: serverWith({ qf4: page({ start: "2026-11-20" }) }) })
    await sync(e)
    expect(setStart).toHaveBeenCalledWith({ start: "2026-11-20" })
  })

  it("on other pages the browser's own copy is not used (it may be another person's)", async () => {
    const { e, setStart } = env({ read: () => page({ start: "2026-01-01" }), get: serverWith({ qf4: page({ start: "2026-11-20" }) }) })
    await sync(e)
    expect(setStart).toHaveBeenCalledWith({ start: "2026-11-20" })
  })

  it("no day yet: the widget is told there is none", async () => {
    const { e, setStart } = env({ get: serverWith({ qf4: page({ start: "" }) }) })
    await sync(e)
    expect(setStart).toHaveBeenCalledWith({ start: null })
  })

  it("nothing saved or signed out: the widget is emptied", async () => {
    const { e, setStart } = env({ get: serverWith(null) })
    await sync(e)
    expect(setStart).toHaveBeenCalledWith({ start: null })
  })

  it("signed in with no saved answers because the person did not say yes: the widget keeps its day", async () => {
    // The server holds nothing for this account (saving is off), so "none saved" says nothing about the phone's own day.
    const { e, setStart } = env({ get: async () => ({ ok: true, json: async () => ({ account: "a", consent: false, answers: null, savedAt: null }) }) })
    await sync(e)
    expect(setStart).not.toHaveBeenCalled()
  })

  it("signed out: the widget is emptied even though the answers are null too", async () => {
    const { e, setStart } = env({ get: async () => ({ ok: true, json: async () => ({ account: null, consent: false, answers: null, savedAt: null }) }) })
    await sync(e)
    expect(setStart).toHaveBeenCalledWith({ start: null })
  })

  it("the server cannot be reached: the widget keeps what it has", async () => {
    const { e, setStart } = env({ get: async () => { throw new Error("offline") } })
    await sync(e)
    expect(setStart).not.toHaveBeenCalled()
  })

  it("the server answers with an error: the widget keeps what it has", async () => {
    const { e, setStart } = env({ get: async () => ({ ok: false, json: async () => ({}) }) })
    await sync(e)
    expect(setStart).not.toHaveBeenCalled()
  })

  it("the quit page's quick look at its own copy never asks the server", async () => {
    const get = vi.fn(serverWith(null))
    const { e, setStart } = env({ path: "/quit", read: () => null, get })
    await sync(e, true)
    expect(get).not.toHaveBeenCalled()
    expect(setStart).not.toHaveBeenCalled()
  })
})

describe("where the site loads the script", () => {
  it("the quit page loads it, so the date reaches the widget from the page itself", () => {
    const html = readFileSync(path.join(process.cwd(), "public", "quit-tool.html"), "utf8")
    expect(html).toContain('<script src="/app-widget.js" defer></script>')
  })
})
