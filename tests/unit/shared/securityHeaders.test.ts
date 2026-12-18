import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import nextConfig from "@/next.config.mjs"
import { SECURITY_HEADERS } from "@/src/shared/securityHeaders.mjs"

const value = (key: string) => SECURITY_HEADERS.find((h) => h.key === key)?.value

describe("the security headers", () => {
  it("forbid every other site from framing a page of ours", () => {
    expect(value("Content-Security-Policy")).toContain("frame-ancestors 'none'")
    expect(value("X-Frame-Options")).toBe("DENY")
  })

  it("stop a browser guessing a file's type", () => {
    expect(value("X-Content-Type-Options")).toBe("nosniff")
  })

  it("keep the page address from leaving the site on a click to another site", () => {
    expect(value("Referrer-Policy")).toBe("strict-origin-when-cross-origin")
  })

  it("go out with every address of the site", async () => {
    const rules = await nextConfig.headers!()
    expect(rules).toEqual([{ source: "/:path*", headers: SECURITY_HEADERS }])
  })
})

describe("keys that must never be committed", () => {
  const ignored = readFileSync(join(__dirname, "../../../.gitignore"), "utf8").split("\n")

  it.each(["*.jks", "*.keystore", "*.p12", "*.p8", "*.mobileprovision"])("ignores %s", (pattern) => {
    expect(ignored).toContain(pattern)
  })
})
