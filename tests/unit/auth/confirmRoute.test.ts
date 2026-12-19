// @vitest-environment node
/**
 * WHAT /auth/confirm DOES WITH EACH EMAIL LINK, AND WHERE A FAILED LINK SENDS THE PERSON.
 *
 * The auth service is stubbed (`verifyOtp`, `exchangeCodeForSession`); what is
 * checked is the route's own decision: accept or refuse, where to go, what
 * reason to give. The real round trip is in tests/e2e/password-reset.spec.ts.
 */
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const verifyOtp = vi.fn()
const exchangeCodeForSession = vi.fn()

vi.mock("@/src/db/supabase", () => ({
  createCallbackSupabaseClient: () => ({
    supabase: { auth: { verifyOtp, exchangeCodeForSession } },
    cookiesWritten: Promise.resolve(),
  }),
}))

import { GET } from "@/app/auth/confirm/route"

const ORIGIN = "https://10kdaysclub.com"
const open = async (query: string) => {
  const res = await GET(new NextRequest(`${ORIGIN}/auth/confirm?${query}`))
  const to = new URL(res.headers.get("location") ?? "", ORIGIN)
  return `${to.pathname}${to.search}`
}

beforeEach(() => {
  verifyOtp.mockReset().mockResolvedValue({ error: null })
  exchangeCodeForSession.mockReset().mockResolvedValue({ error: null })
})

describe("a good link", () => {
  it("a reset token is checked as a recovery and leads to the new-password page", async () => {
    expect(await open("token_hash=abc&type=recovery")).toBe("/auth/reset-password")
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "abc", type: "recovery" })
  })

  it("a sign-up token is checked as an email and leads to its next page", async () => {
    const redirect = encodeURIComponent(`${ORIGIN}/auth/confirm?next=/quit`)
    expect(await open(`token_hash=abc&type=email&redirect_to=${redirect}`)).toBe("/quit")
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "abc", type: "email" })
  })

  it("an old reset link with a code still opens the new-password page", async () => {
    expect(await open("code=abc&next=/auth/reset-password")).toBe("/auth/reset-password")
  })
})

describe("a link that is refused", () => {
  it.each(["magiclink", "invite", "email_change"])("a %s token never reaches the auth service", async (type) => {
    expect(await open(`token_hash=abc&type=${type}`)).toBe("/auth/login?error=link_not_supported")
    expect(verifyOtp).not.toHaveBeenCalled()
  })

  it("a token with no type is refused the same way", async () => {
    expect(await open("token_hash=abc")).toBe("/auth/login?error=link_not_supported")
    expect(verifyOtp).not.toHaveBeenCalled()
  })

  it("a link with nothing in it says it is incomplete", async () => {
    expect(await open("")).toBe("/auth/login?error=missing_code")
  })
})

describe("a link the auth service turns down", () => {
  it("an expired reset link goes to ask for a new one, saying expired", async () => {
    verifyOtp.mockResolvedValue({ error: { name: "AuthApiError", code: "otp_expired", status: 403 } })
    expect(await open("token_hash=abc&type=recovery")).toBe("/auth/forgot-password?error=link_expired")
  })

  it("an expired sign-up link goes to log in, saying expired", async () => {
    verifyOtp.mockResolvedValue({ error: { name: "AuthApiError", code: "otp_expired", status: 403 } })
    expect(await open("token_hash=abc&type=email")).toBe("/auth/login?error=link_expired")
  })

  it("a busy service is not reported as expired", async () => {
    verifyOtp.mockResolvedValue({ error: { name: "AuthApiError", code: "over_request_rate_limit", status: 429 } })
    expect(await open("token_hash=abc&type=recovery")).toBe("/auth/forgot-password?error=try_again")
  })

  it("an old reset code opened in another browser says so, not expired", async () => {
    exchangeCodeForSession.mockResolvedValue({
      error: { name: "AuthPKCECodeVerifierMissingError", status: 500, message: "PKCE code verifier not found in storage." },
    })
    expect(await open("code=abc&next=/auth/reset-password")).toBe("/auth/forgot-password?error=other_browser")
  })
})
