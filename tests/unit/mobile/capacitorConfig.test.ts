import { afterEach, describe, expect, it, vi } from "vitest"

/**
 * A store build of the phone app opens the live site over https.
 * A test build may point at a dev server through CAP_SERVER_URL; if that ever
 * leaked into the default, Apple rejects the app and users see a dead address
 * (capacitor.config.ts, Plans/app.md).
 */
describe("phone app settings", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it("opens the live site over https when no test address is set", async () => {
    vi.stubEnv("CAP_SERVER_URL", "")
    const { default: config, LIVE_APP_URL } = await import("@/capacitor.config")
    expect(config.server?.url).toBe(LIVE_APP_URL)
    expect(LIVE_APP_URL).toBe("https://10kdaysclub.com")
    expect(config.server?.cleartext).toBe(false)
  })
})
