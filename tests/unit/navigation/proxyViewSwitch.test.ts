// @vitest-environment node
/**
 * THE OWNER'S SWITCH AT THE PROXY (src/shared/siteScope.ts, `SWITCH_COOKIE`):
 * a listed account sees the whole site, or, once switched, what a visitor sees.
 * The sign-in check is replaced, so each request is a known account's.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"

const account = vi.hoisted(() => ({ id: "owner-id" as string | null }))
vi.mock("@/src/db/authResilience", async (original) => ({
  ...(await original<typeof import("@/src/db/authResilience")>()),
  checkSignIn: async () => (account.id ? { state: "signed-in", user: { id: account.id } } : { state: "signed-out" }),
}))

import { proxy } from "../../../proxy"
import { ROUTES } from "@/src/shared/routes"
import { SCOPE_COOKIE, SWITCH_COOKIE } from "@/src/shared/siteScope"

beforeEach(() => {
  account.id = "owner-id"
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://stub.supabase.co")
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "stub-anon-key")
  vi.stubEnv("FULL_SITE_ACCOUNTS", "owner-id")
})
afterEach(() => vi.unstubAllEnvs())

function open(pathname: string, cookies: Record<string, string> = {}) {
  const request = new NextRequest(new URL(pathname, "https://10kdaysclub.com"))
  for (const [name, value] of Object.entries(cookies)) request.cookies.set(name, value)
  return proxy(request)
}
const sentTo = (res: Response) => {
  const to = res.headers.get("location")
  return to ? new URL(to).pathname : null
}

describe("the owner's account", () => {
  it("gets the switch", async () => {
    expect((await open(ROUTES.dashboard)).cookies.get(SWITCH_COOKIE)?.value).toBe("1")
  })

  it("opens a hidden page in his own view", async () => {
    expect(sentTo(await open(ROUTES.plan, { [SCOPE_COOKIE]: "full" }))).toBeNull()
  })

  it("is sent Home from a hidden page in the visitor's view", async () => {
    expect(sentTo(await open(ROUTES.plan, { [SCOPE_COOKIE]: "launch" }))).toBe(ROUTES.dashboard)
  })

  it("stays in the visitor's view from page to page", async () => {
    const res = await open(ROUTES.dashboard, { [SCOPE_COOKIE]: "launch", [SWITCH_COOKIE]: "1" })
    expect(res.headers.get("set-cookie")).toBeNull()
  })
})

describe("everyone else", () => {
  it("gets no switch", async () => {
    account.id = "someone-else"
    expect((await open(ROUTES.dashboard)).cookies.get(SWITCH_COOKIE)).toBeUndefined()
  })

  it("loses a switch left in the browser by the owner", async () => {
    account.id = "someone-else"
    expect((await open(ROUTES.dashboard, { [SWITCH_COOKIE]: "1" })).cookies.get(SWITCH_COOKIE)?.value).toBe("")
  })

  it("opens no hidden page with forged cookies", async () => {
    account.id = "someone-else"
    expect(sentTo(await open(ROUTES.plan, { [SCOPE_COOKIE]: "full", [SWITCH_COOKIE]: "1" }))).toBe(ROUTES.dashboard)
  })
})
