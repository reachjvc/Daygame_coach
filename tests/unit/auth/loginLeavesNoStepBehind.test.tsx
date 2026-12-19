// @vitest-environment jsdom
/**
 * AFTER LOGGING IN, BACK DOES NOT SHOW THE LOGIN PAGE AGAIN.
 *
 * Found on the app's emulator (2026-12-19): log in, land on Home, press Back,
 * and the Login page came back, to a person who is signed in. Going to Home
 * must replace the login page in the history, not stack on top of it.
 */

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import LoginPageClient from "@/app/auth/login/LoginPageClient"

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }))
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@/src/db", () => ({
  createBrowserSupabaseClient: () => ({ auth: { signInWithPassword: async () => ({ error: null }) } }),
}))

beforeEach(() => {
  router.push.mockClear()
  router.replace.mockClear()
  vi.stubGlobal("caches", { keys: async () => [], delete: async () => true })
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ destination: "/dashboard" }) })))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test("a sign-in that succeeds replaces the login page with the page it leads to", async () => {
  render(<LoginPageClient />)
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "b@example.com" } })
  fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "Secret123" } })
  fireEvent.submit(screen.getByLabelText(/email/i).closest("form")!)
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/dashboard"))
  expect(router.push, "push would leave the login page one Back press behind Home").not.toHaveBeenCalled()
})
