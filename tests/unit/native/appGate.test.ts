import { describe, expect, it } from "vitest"
import { APP_SIGN_UP, appGate, appGateApplies } from "@/src/native/appGate"
import { APP_UA_MARK } from "@/src/native/appMode"
import { ROUTES } from "@/src/shared/routes"

/**
 * In the phone app an account comes first (his Q5, Plans/app.md). These check
 * where the gate sends each kind of page; proxy.ts applies it to app requests.
 */
describe("the phone app's account gate", () => {
  it("applies only to the app's browser name", () => {
    expect(appGateApplies(`Mozilla/5.0 Chrome/140 Mobile ${APP_UA_MARK}`)).toBe(true)
    expect(appGateApplies("Mozilla/5.0 Chrome/140 Mobile")).toBe(false)
    expect(appGateApplies(null)).toBe(false)
  })

  it("sends a signed-out user from the front page to sign-up", () => {
    expect(appGate("/", false)).toBe(APP_SIGN_UP)
  })

  it("sends a signed-in user from the front page to Home", () => {
    expect(appGate("/", true)).toBe(ROUTES.dashboard)
  })

  it("sends a signed-out user from the quit tools to sign-up", () => {
    expect(appGate(ROUTES.quit, false)).toBe(APP_SIGN_UP)
  })

  it("lets a signed-out user reach sign-up, log in, privacy and how to delete", () => {
    for (const page of [APP_SIGN_UP, "/auth/login", "/auth/forgot-password", "/privacy", "/delete-account"]) {
      expect(appGate(page, false)).toBeNull()
    }
  })

  it("lets a signed-out user open an email link and its Continue page (the app opens /auth/confirm)", () => {
    for (const page of ["/auth/confirm", "/auth/confirm/continue"]) expect(appGate(page, false)).toBeNull()
  })

  it("leaves private pages to the proxy's own log-in rule", () => {
    expect(appGate(ROUTES.dashboard, false)).toBeNull()
  })

  it("lets a signed-in user open the quit tools", () => {
    expect(appGate(ROUTES.quit, true)).toBeNull()
  })
})
