// @vitest-environment jsdom
/**
 * A PHONE THAT WAS SIGNED IN SAYS "SIGNED OUT" WHEN ITS FIRST ANSWER IS "SIGN IN", NOT "THIS DEVICE ONLY".
 *
 * Time Log QA u5-r2-05: a no-signal reload, then the session ended; once the signal came back the
 * header said only "This device only" (a grey dot on a phone), with no Sign in button, though his
 * time was only on the phone. A browser that was never signed in keeps saying "This device only".
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { cleanup } from "@testing-library/react"

import { renderDevice, wait } from "./deviceHarness"
import { baseState } from "./helpers"

beforeEach(() => {
  window.localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2026-08-10T11:00:00.000Z"))
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Authentication required" }), { status: 401 })))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
})

describe("the first answer says to sign in", () => {
  test("a browser that holds an account's copy shows Signed out", async () => {
    const device = renderDevice(baseState(), { account: "user-1" })
    await wait(2_000)
    expect(device.sync().status).toBe("signed-out")
  })

  test("a browser that was never signed in still shows This device only", async () => {
    const device = renderDevice(baseState())
    await wait(2_000)
    expect(device.sync().status).toBe("local-only")
  })
})

describe("the banner", () => {
  test("says to sign in with the same account", async () => {
    const { render, screen } = await import("@testing-library/react")
    const { SignedOutBanner } = await import("@/src/timetrack/components/SignedOutBanner")
    render(<SignedOutBanner pending={2} />)
    expect(screen.getByText(/with the same account/)).toBeTruthy()
  })
})
