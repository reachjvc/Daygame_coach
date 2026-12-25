import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const added = vi.fn(async () => true)
vi.mock("@/src/db/siteVisitsRepo", () => ({ addVisitSteps: (...a: unknown[]) => added(...(a as [])) }))
vi.mock("@/src/db/auth", () => ({ optionalUserId: async () => null }))

import { POST } from "@/app/api/visits/route"

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
const HEADLESS = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36"
const body = JSON.stringify({ id: "3f2c1a9e-8b7d-4c6e-9f10-2a3b4c5d6e7f", kind: "quit", steps: [[0, "s", "", "pick", ""]] })
const send = (ua: string, extra: Record<string, string> = {}) =>
  POST(new NextRequest("https://10kdaysclub.com/api/visits", { method: "POST", body, headers: { "content-type": "application/json", "user-agent": ua, ...extra } }))

describe("POST /api/visits", () => {
  beforeEach(() => {
    added.mockClear()
    vi.stubEnv("VERCEL_ENV", "production")
  })
  afterEach(() => vi.unstubAllEnvs())

  it("stores a person's steps on the live site", async () => {
    await send(IPHONE)
    expect(added).toHaveBeenCalledTimes(1)
  })

  it("does not store a headless browser's steps", async () => {
    await send(HEADLESS)
    expect(added).not.toHaveBeenCalled()
  })

  it("does not store anything outside the live site", async () => {
    vi.stubEnv("VERCEL_ENV", "preview")
    await send(IPHONE)
    expect(added).not.toHaveBeenCalled()
  })

  it("does not store the owner's own browser", async () => {
    await send(IPHONE, { cookie: "site_scope=full" })
    expect(added).not.toHaveBeenCalled()
  })

  it("does not store the owner's browser while it looks at the visitor's view", async () => {
    await send(IPHONE, { cookie: "site_scope=launch; site_switch=1" })
    expect(added).not.toHaveBeenCalled()
  })

  it("answers 204 whatever it does, so a page never waits on it", async () => {
    expect((await send(HEADLESS)).status).toBe(204)
  })
})
