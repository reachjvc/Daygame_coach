/**
 * THE SIGN-UP EMAIL'S LINK WORKS IN ANY BROWSER, AND ONLY LEADS ON TO THIS SITE
 * (src/shared/confirmLink.ts, supabase/templates/confirm-signup.html).
 */
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import {
  CONFIRM_FAILURES,
  CONFIRM_NOTICES,
  confirmFailureOf,
  confirmTokenType,
  destinationAfterConfirm,
  failurePath,
  nextAfterConfirm,
} from "@/src/shared/confirmLink"

const ORIGIN = "https://10kdaysclub.com"
const next = (query: string) => nextAfterConfirm(new URLSearchParams(query), ORIGIN)

describe("where the confirm link leads", () => {
  it("follows the next page inside the sign-up's redirect address", () => {
    expect(next(`token_hash=x&type=email&redirect_to=${encodeURIComponent(`${ORIGIN}/auth/confirm?next=/quit`)}`)).toBe("/quit")
  })

  it("reads the redirect address the same when the email did not encode it", () => {
    expect(next(`token_hash=x&type=email&redirect_to=${ORIGIN}/auth/confirm?next=/quit`)).toBe("/quit")
  })

  it("never leads to another site", () => {
    expect(next(`redirect_to=${encodeURIComponent("https://evil.example/auth/confirm?next=/quit")}`)).toBe("/redirect")
    expect(next(`redirect_to=${encodeURIComponent(`${ORIGIN}/auth/confirm?next=//evil.example`)}`)).toBe("/redirect")
  })

  it("keeps the plain next of the password-reset link", () => {
    expect(next("code=abc&next=/auth/reset-password")).toBe("/auth/reset-password")
  })
})

describe("the sign-up email template", () => {
  const template = readFileSync(join(process.cwd(), "supabase/templates/confirm-signup.html"), "utf8")

  it("links to our confirm page with a token, never the browser-bound code link", () => {
    expect(template).toContain("{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&redirect_to={{ .RedirectTo }}")
    expect(template).not.toContain("ConfirmationURL")
  })
})

describe("the password-reset email template", () => {
  const template = readFileSync(join(process.cwd(), "supabase/templates/recovery.html"), "utf8")

  it("links to our confirm page with a recovery token, never the browser-bound code link", () => {
    expect(template).toContain("{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&redirect_to={{ .RedirectTo }}")
    expect(template).not.toContain("ConfirmationURL")
  })

  it("is the one the test backend is set up with", () => {
    const config = readFileSync(join(process.cwd(), "tests/db/supabase/config.toml"), "utf8")
    expect(config).toContain("[auth.email.template.recovery]")
    expect(config).toContain('content_path = "./supabase/templates/recovery.html"')
  })
})

describe("which link types the confirm page accepts", () => {
  it.each(["email", "signup", "recovery"])("accepts %s", (type) => {
    expect(confirmTokenType(type)).toBe(type)
  })

  it.each(["magiclink", "invite", "email_change", "sms", "", "RECOVERY"])("refuses %j", (type) => {
    expect(confirmTokenType(type)).toBeNull()
  })

  it("refuses a link with no type", () => {
    expect(confirmTokenType(null)).toBeNull()
  })
})

describe("where a good link leads", () => {
  const back = (type: "email" | "recovery", query: string) => destinationAfterConfirm(new URLSearchParams(query), ORIGIN, type)

  it("a reset link leads to the set-a-new-password page", () => {
    expect(back("recovery", `redirect_to=${encodeURIComponent(`${ORIGIN}/auth/confirm?next=/auth/reset-password`)}`)).toBe("/auth/reset-password")
  })

  it("a reset link still leads there when the email lost its redirect address", () => {
    expect(back("recovery", "token_hash=x")).toBe("/auth/reset-password")
  })

  it("a reset link cannot be sent on to another page by a changed address", () => {
    expect(back("recovery", `next=${encodeURIComponent("/quit")}`)).toBe("/auth/reset-password")
  })

  it("a sign-up link still follows its own next page", () => {
    expect(back("email", `redirect_to=${encodeURIComponent(`${ORIGIN}/auth/confirm?next=/quit`)}`)).toBe("/quit")
  })
})

describe("why a link failed", () => {
  it("says expired only when the auth service said so", () => {
    expect(confirmFailureOf({ name: "AuthApiError", code: "otp_expired", status: 403 })).toBe("link_expired")
  })

  it("an old code link opened in another browser is the browser's fault, not age", () => {
    expect(confirmFailureOf({ name: "AuthPKCECodeVerifierMissingError", status: 500, message: "PKCE code verifier not found in storage." })).toBe("other_browser")
  })

  it("a busy service says try again, not expired", () => {
    expect(confirmFailureOf({ name: "AuthApiError", code: "over_request_rate_limit", status: 429 })).toBe("try_again")
  })

  it("a service that cannot be reached says try again, not expired", () => {
    expect(confirmFailureOf({ name: "AuthRetryableFetchError", status: 0, message: "fetch failed" })).toBe("try_again")
  })

  it("a failure nobody planned for says so plainly and never expired", () => {
    const failure = confirmFailureOf({ name: "AuthApiError", code: "validation_failed", status: 422 })
    expect(failure).toBe("confirm_failed")
    expect(CONFIRM_NOTICES[failure].signup).not.toMatch(/expired/i)
    expect(CONFIRM_NOTICES[failure].reset).not.toMatch(/expired/i)
  })

  it("only the expired notice uses the word expired", () => {
    const sayExpired = CONFIRM_FAILURES.filter((f) => /expired/i.test(CONFIRM_NOTICES[f].signup + CONFIRM_NOTICES[f].reset))
    expect(sayExpired).toEqual(["link_expired"])
  })

  it("every failure has a notice for the sign-up page and one for the reset page", () => {
    for (const f of CONFIRM_FAILURES) {
      expect(CONFIRM_NOTICES[f].signup.length).toBeGreaterThan(10)
      expect(CONFIRM_NOTICES[f].reset.length).toBeGreaterThan(10)
    }
  })

  it("a failed reset goes to ask again; a failed sign-up goes to log in", () => {
    expect(failurePath("link_expired", true)).toBe("/auth/forgot-password?error=link_expired")
    expect(failurePath("link_expired", false)).toBe("/auth/login?error=link_expired")
  })
})
