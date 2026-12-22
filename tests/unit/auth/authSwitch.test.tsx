// @vitest-environment jsdom
/**
 * "SIGN UP | LOG IN" SITS ON BOTH FORMS, MARKS WHERE YOU ARE, AND LEADS TO THE OTHER.
 *
 * The phone app opens sign-up for every signed-out person, returning members
 * too (src/native/appGate.ts). If the switch disappears from either page, or
 * points the wrong way, a member has no plain way to log in.
 */
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import LoginPageClient from "@/app/auth/login/LoginPageClient"
import SignUpPage from "@/app/auth/sign-up/page"

let query = new URLSearchParams()
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => query,
}))
vi.mock("@/src/db", () => ({ createBrowserSupabaseClient: () => ({ auth: {} }) }))

afterEach(() => {
  cleanup()
  query = new URLSearchParams()
})

describe("the sign up / log in switch", () => {
  it("on sign-up: 'Sign up' is the current half, 'Log in' leads to the login page", () => {
    render(<SignUpPage />)
    expect(screen.getByTestId("auth-switch-sign-up").getAttribute("aria-current")).toBe("page")
    expect(screen.getByTestId("auth-switch-log-in").getAttribute("href")).toBe("/auth/login")
  })

  it("on log-in: 'Log in' is the current half, 'Sign up' leads to the sign-up page", () => {
    render(<LoginPageClient />)
    expect(screen.getByTestId("auth-switch-log-in").getAttribute("aria-current")).toBe("page")
    expect(screen.getByTestId("auth-switch-sign-up").getAttribute("href")).toBe("/auth/sign-up")
  })

  it("on log-in, the page a person was headed to is kept on the 'Log in' half", () => {
    query = new URLSearchParams({ next: "/settings" })
    render(<LoginPageClient />)
    expect(screen.getByTestId("auth-switch-log-in").getAttribute("href")).toBe("/auth/login?next=%2Fsettings")
  })
})
