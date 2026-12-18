/**
 * THE SIGN-UP EMAIL'S LINK WORKS IN ANY BROWSER, AND ONLY LEADS ON TO THIS SITE
 * (src/shared/confirmLink.ts, supabase/templates/confirm-signup.html).
 */
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { nextAfterConfirm } from "@/src/shared/confirmLink"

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
