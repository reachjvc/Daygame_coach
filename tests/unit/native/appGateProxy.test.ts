// @vitest-environment node
/**
 * The proxy applies the phone app's account gate (src/native/appGate.ts, his
 * Q5) to app requests only. Signed out (no session cookie), so `getUser()`
 * answers "no user" without a network call.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { proxy } from "../../../proxy"
import { APP_UA_MARK } from "@/src/native/appMode"
import { ROUTES } from "@/src/shared/routes"

const BASE = "https://example.test"
const APP_UA = `Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile ${APP_UA_MARK}`
const WEB_UA = "Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile"
const req = (pathname: string, ua: string) => new NextRequest(new URL(pathname, BASE), { headers: { "user-agent": ua } })

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://stub.supabase.co")
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "stub-anon-key")
})
afterEach(() => vi.unstubAllEnvs())

const redirectedTo = (res: Response) => {
  const to = res.headers.get("location")
  return to ? new URL(to).pathname : null
}

describe("the proxy and the phone app's account gate", () => {
  it("sends the app's signed-out front page to sign-up", async () => {
    expect(redirectedTo(await proxy(req("/", APP_UA)))).toBe("/auth/sign-up")
  })

  it("sends the app's signed-out quit tools to sign-up", async () => {
    expect(redirectedTo(await proxy(req(ROUTES.quitNicotine, APP_UA)))).toBe("/auth/sign-up")
  })

  it("opens the log-in page in the app", async () => {
    expect(redirectedTo(await proxy(req("/auth/login", APP_UA)))).toBeNull()
  })

  it("leaves the website's front page and quit tools open to everyone", async () => {
    expect(redirectedTo(await proxy(req("/", WEB_UA)))).toBeNull()
    expect(redirectedTo(await proxy(req(ROUTES.quitNicotine, WEB_UA)))).toBeNull()
  })
})
