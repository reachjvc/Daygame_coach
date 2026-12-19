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

import { GET, POST } from "@/app/auth/confirm/route"

const ORIGIN = "https://10kdaysclub.com"
const where = (res: Response) => {
  const to = new URL(res.headers.get("location") ?? "", ORIGIN)
  return `${to.pathname}${to.search}`
}
/** A visit to the link: a token link only shows the Continue page, an old code link is checked. */
const visit = async (query: string) => where(await GET(new NextRequest(`${ORIGIN}/auth/confirm?${query}`)))
/** A tap on the Continue button: what a token link's check does. */
const tap = async (query: string, headers: Record<string, string> = {}) => {
  const res = await POST(
    new NextRequest(`${ORIGIN}/auth/confirm`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", origin: ORIGIN, ...headers },
      body: new URLSearchParams(query).toString(),
    }),
  )
  return { res, to: res.headers.get("location") ? where(res) : null }
}
const open = async (query: string) => (query.includes("token_hash") ? (await tap(query)).to : visit(query))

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

describe("a visit to a token link", () => {
  it("shows the Continue page and does not check the token", async () => {
    const redirect = encodeURIComponent(`${ORIGIN}/auth/confirm?next=/quit`)
    const to = await visit(`token_hash=abc&type=email&redirect_to=${redirect}`)
    expect(to).toBe(`/auth/confirm/continue?token_hash=abc&type=email&redirect_to=${redirect}`)
    expect(verifyOtp).not.toHaveBeenCalled()
  })

  it("a reset link shows the same page, also without checking", async () => {
    expect(await visit("token_hash=abc&type=recovery")).toBe("/auth/confirm/continue?token_hash=abc&type=recovery")
    expect(verifyOtp).not.toHaveBeenCalled()
  })

  it("is answered with a 303, so a mail scanner or browser follows it with a plain GET", async () => {
    const res = await GET(new NextRequest(`${ORIGIN}/auth/confirm?token_hash=abc&type=recovery`))
    expect(res.status).toBe(303)
  })

  it("an old link with a code is still checked on the visit", async () => {
    expect(await visit("code=abc&next=/auth/reset-password")).toBe("/auth/reset-password")
    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc")
  })
})

describe("the Continue button's tap", () => {
  it("is answered with a 303, so the browser follows it with a GET", async () => {
    expect((await tap("token_hash=abc&type=recovery")).res.status).toBe(303)
  })

  it("a form from another site is refused and checks nothing", async () => {
    const { res } = await tap("token_hash=abc&type=recovery", { origin: "https://evil.example" })
    expect(res.status).toBe(403)
    expect(verifyOtp).not.toHaveBeenCalled()
  })

  it("a browser that says it came from another site is refused and checks nothing", async () => {
    const { res } = await tap("token_hash=abc&type=recovery", { "sec-fetch-site": "cross-site" })
    expect(res.status).toBe(403)
    expect(verifyOtp).not.toHaveBeenCalled()
  })

  it("anything but a form is refused", async () => {
    const { res } = await tap("token_hash=abc&type=recovery", { "content-type": "application/json" })
    expect(res.status).toBe(415)
    expect(verifyOtp).not.toHaveBeenCalled()
  })

  it("a redirect address on another site still ends on this site's default page", async () => {
    const to = await open("token_hash=abc&type=email&redirect_to=https%3A%2F%2Fevil.example%2Fauth%2Fconfirm%3Fnext%3D%2F%2Fevil.example")
    expect(to).not.toContain("evil")
    expect(to?.startsWith("/")).toBe(true)
    expect(to?.startsWith("//")).toBe(false)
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

  it("a visit with a token of a kind this site never sends goes straight to the refusal, not the Continue page", async () => {
    expect(await visit("token_hash=abc&type=magiclink")).toBe("/auth/login?error=link_not_supported")
  })

  it("a tap with nothing in it says it is incomplete", async () => {
    expect((await tap("")).to).toBe("/auth/login?error=missing_code")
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
