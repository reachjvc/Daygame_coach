// @vitest-environment jsdom
/**
 * THE PHONE APP REGISTERS ITS FIREBASE TOKEN WITH THE ACCOUNT (Plans/app.md, step 6).
 *
 * The app's native part (`AppPush`) is faked on `window.Capacitor`, as the real
 * app puts it there, and the server is faked. What is checked is what the
 * person and the account see:
 *   - a tap on "Turn on" asks Android and registers the token it gets back;
 *   - a refusal registers nothing;
 *   - opening the app never asks, and keeps a replaced token's row (`oldToken`);
 *   - an app built without Firebase, and the website, change nothing;
 *   - signing out removes the phone's row and throws the token away.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { claimThisPhone, forgetThisPhone, refreshThisPhone, registerThisPhone } from "@/src/notifications/appDeviceClient"
import { appPushStatus, knownAppToken, rememberAppToken } from "@/src/native/appPush"
import { claimThisDevice, forgetThisDevice } from "@/src/notifications/pushClient"

const TOKEN = "a".repeat(30)
const NEWER = "b".repeat(30)

type Status = { configured: boolean; permission: "granted" | "denied" | "prompt" }

function theApp(status: Status, token: string | undefined = TOKEN) {
  const plugin = {
    status: vi.fn(async () => status),
    register: vi.fn(async () => ({ permission: status.permission === "prompt" ? "granted" : status.permission, ...(token ? { token } : {}) })),
    forget: vi.fn(async () => {}),
  }
  vi.stubGlobal("Capacitor", { isPluginAvailable: (name: string) => name === "AppPush", Plugins: { AppPush: plugin } })
  return plugin
}

function theServer(answer: object = { id: "row-1", enabled: true, timerRunning: true, account: "u1" }) {
  const posts: { url: string; body: Record<string, unknown> }[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: { body: string }) => {
      posts.push({ url, body: JSON.parse(init.body) })
      return new Response(JSON.stringify(answer), { status: 200 })
    }),
  )
  return posts
}

beforeEach(() => {
  rememberAppToken(null)
  window.localStorage.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe("Turn on, inside the app", () => {
  it("asks Android, then registers the token with the account", async () => {
    const app = theApp({ configured: true, permission: "prompt" })
    const posts = theServer()

    const got = await registerThisPhone("enable")

    expect(app.register).toHaveBeenCalledTimes(1)
    expect(posts).toEqual([{ url: "/api/notifications/app-device", body: { token: TOKEN, intent: "enable" } }])
    expect(got).toMatchObject({ permission: "granted", answer: { id: "row-1", enabled: true } })
    expect(knownAppToken()).toBe(TOKEN)
  })

  it("registers nothing when the person says no to Android's question", async () => {
    theApp({ configured: true, permission: "denied" }, undefined)
    const posts = theServer()

    expect(await registerThisPhone("enable")).toEqual({ permission: "denied" })

    expect(posts).toEqual([])
    expect(knownAppToken()).toBeNull()
  })
})

describe("opening the app with notifications already allowed", () => {
  it("registers the current token without ever asking", async () => {
    const app = theApp({ configured: true, permission: "granted" })
    const posts = theServer()

    expect(await claimThisPhone()).toBe("ok")

    expect(posts).toEqual([{ url: "/api/notifications/app-device", body: { token: TOKEN, intent: "refresh" } }])
    expect(app.status).toHaveBeenCalled()
  })

  it("lets the row follow a token Firebase replaced", async () => {
    rememberAppToken(TOKEN)
    theApp({ configured: true, permission: "granted" }, NEWER)
    const posts = theServer()

    await refreshThisPhone()

    expect(posts[0].body).toEqual({ token: NEWER, intent: "refresh", oldToken: TOKEN })
    expect(knownAppToken()).toBe(NEWER)
  })

  it("forgets the kept token when the server has no such device (the person removed it)", async () => {
    rememberAppToken(TOKEN)
    theApp({ configured: true, permission: "granted" })
    theServer({ id: null, enabled: false, timerRunning: false, account: "u1" })

    await refreshThisPhone()

    expect(knownAppToken()).toBeNull()
  })

  it("does not ask, and registers nothing, when the person has not allowed notifications", async () => {
    const app = theApp({ configured: true, permission: "prompt" })
    const posts = theServer()

    expect(await claimThisPhone()).toBe("none")

    expect(app.register).not.toHaveBeenCalled()
    expect(posts).toEqual([])
  })
})

describe("an app built before the owner's Firebase file", () => {
  it("says it cannot send, so the page offers no switch, and registers nothing", async () => {
    const app = theApp({ configured: false, permission: "granted" }, undefined)
    const posts = theServer()

    expect(await claimThisPhone()).toBe("none")
    expect(await refreshThisPhone()).toBeNull()

    expect(app.register).not.toHaveBeenCalled()
    expect(posts).toEqual([])
  })

  it("an app too old to have the part, and the website, answer no part at all", async () => {
    vi.stubGlobal("Capacitor", { isPluginAvailable: () => false })
    expect(await appPushStatus()).toBeNull()
    vi.unstubAllGlobals()
    expect(await appPushStatus()).toBeNull()
  })
})

describe("signing out of the app", () => {
  it("removes this phone's row and has Firebase throw the token away", async () => {
    rememberAppToken(TOKEN)
    const app = theApp({ configured: true, permission: "granted" })
    const posts = theServer({ ok: true })

    await forgetThisDevice()

    expect(posts).toEqual([{ url: "/api/notifications/devices/forget", body: { appToken: TOKEN } }])
    expect(app.forget).toHaveBeenCalledTimes(1)
    expect(knownAppToken()).toBeNull()
  })

  it("still throws the token away when the server cannot be reached, so what is sent to it reaches nobody", async () => {
    rememberAppToken(TOKEN)
    const app = theApp({ configured: true, permission: "granted" })
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("no signal"))))

    await forgetThisPhone()

    expect(app.forget).toHaveBeenCalledTimes(1)
  })
})

describe("the website, where there is no app part", () => {
  it("keeps the browser's own path: nothing is registered through the phone route", async () => {
    const posts = theServer()
    expect(await claimThisDevice()).toBe("none")
    await forgetThisDevice()
    expect(posts.filter((p) => p.url.includes("app-device") || "appToken" in p.body)).toEqual([])
  })
})
