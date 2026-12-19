// @vitest-environment node
/**
 * THE LAUNCH SITE AT THE PROXY (src/shared/siteScope.ts): a page outside it is
 * refused to everyone but the listed accounts. Signed out only here: a
 * signed-in request needs the sign-in service, which the end-to-end test
 * (tests/e2e/launch-scope.spec.ts) has.
 */

import { afterEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { proxy } from "../../../proxy"
import { ROUTES } from "@/src/shared/routes"
import { SCOPE_COOKIE } from "@/src/shared/siteScope"

/** With no session cookie, `getUser()` answers "no user" without a network call. */
function stubSupabaseEnv() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://stub.supabase.co")
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "stub-anon-key")
}

afterEach(() => {
  vi.unstubAllEnvs()
})

const BASE = "https://10kdaysclub.com"
function req(pathname: string, cookie?: string) {
  const r = new NextRequest(new URL(pathname, BASE))
  if (cookie) r.cookies.set(SCOPE_COOKIE, cookie)
  return r
}
const location = (res: Response) => {
  const to = res.headers.get("location")
  return to ? new URL(to).pathname : null
}

describe("signed out, on the launch site (production: no SITE_SCOPE)", () => {
  it.each([ROUTES.life, ROUTES.dating, ROUTES.pricing, "/test/goals"])("%s, a public page outside it, goes to the front page", async (page) => {
    stubSupabaseEnv()
    expect(location(await proxy(req(page)))).toBe("/")
  })

  it("a private page outside it still asks to log in first, so a listed account lands where it was going", async () => {
    stubSupabaseEnv()
    const to = new URL((await proxy(req(ROUTES.plan))).headers.get("location")!)
    expect(to.pathname).toBe("/auth/login")
    expect(to.searchParams.get("next")).toBe(ROUTES.plan)
  })

  it("a forged whole-site cookie opens nothing", async () => {
    stubSupabaseEnv()
    expect(location(await proxy(req(ROUTES.life, "full")))).toBe("/")
  })

  it("the front page opens without a cookie being written", async () => {
    stubSupabaseEnv()
    const res = await proxy(req("/"))
    expect(res.status).toBe(200)
    expect(res.headers.get("set-cookie")).toBeNull()
  })
})

describe("tests and development (SITE_SCOPE=full)", () => {
  it("a page outside the launch site opens", async () => {
    stubSupabaseEnv()
    vi.stubEnv("SITE_SCOPE", "full")
    const res = await proxy(req(ROUTES.life))
    expect(res.status).toBe(200)
    expect(location(res)).toBeNull()
  })

  it("the page is told to show the links to the whole site", async () => {
    stubSupabaseEnv()
    vi.stubEnv("SITE_SCOPE", "full")
    const res = await proxy(req("/"))
    expect(res.cookies.get(SCOPE_COOKIE)?.value).toBe("full")
  })

  it("a browser that asks for the launch site gets it", async () => {
    stubSupabaseEnv()
    vi.stubEnv("SITE_SCOPE", "full")
    expect(location(await proxy(req(ROUTES.life, "launch")))).toBe("/")
  })
})
