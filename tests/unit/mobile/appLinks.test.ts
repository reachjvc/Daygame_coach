import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server"
import { config as proxyConfig } from "../../../proxy"
import capacitorConfig, { LIVE_APP_URL } from "@/capacitor.config"
import { BRAND } from "@/src/shared/brand"

/**
 * LINKS FROM EMAILS OPEN THE APP (Plans/app.md step 8). Android opens a link in
 * the app only if the site vouches for the app at
 * /.well-known/assetlinks.json and the app's manifest asks for that address.
 * Three files must agree; this keeps them from drifting apart.
 */
const ROOT = path.resolve(__dirname, "../../..")
const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8")

type Statement = {
  relation: string[]
  target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] }
}
const statements = JSON.parse(read("public/.well-known/assetlinks.json")) as Statement[]

describe("the site's list of apps allowed to open its links (assetlinks.json)", () => {
  it("names the app by the id the store knows it by", () => {
    expect(statements.map((s) => s.target.package_name)).toEqual([capacitorConfig.appId])
    expect(capacitorConfig.appId).toBe("com.tenkdaysclub.app")
  })

  it("asks for the permission to open links, as an Android app", () => {
    expect(statements[0].relation).toEqual(["delegate_permission/common.handle_all_urls"])
    expect(statements[0].target.namespace).toBe("android_app")
  })

  it("lists signing-key fingerprints in Android's form: 32 upper-case hex pairs with colons", () => {
    const prints = statements[0].target.sha256_cert_fingerprints
    expect(prints.length).toBeGreaterThan(0)
    for (const print of prints) expect(print).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/)
  })

  it("lists each fingerprint once", () => {
    const prints = statements[0].target.sha256_cert_fingerprints
    expect(new Set(prints).size).toBe(prints.length)
  })

  it("is not caught by the sign-in guard, which would redirect Android's check to the log-in page", () => {
    const reached = unstable_doesMiddlewareMatch({
      config: proxyConfig,
      url: `${LIVE_APP_URL}/.well-known/assetlinks.json`,
    })
    expect(reached).toBe(false)
  })
})

describe("the app's request to open email links (AndroidManifest.xml)", () => {
  const manifest = read("mobile/android/app/src/main/AndroidManifest.xml")
  const filters = [...manifest.matchAll(/<intent-filter android:autoVerify="true">([\s\S]*?)<\/intent-filter>/g)].map((m) => m[1])
  const data = filters.flatMap((f) => [...f.matchAll(/<data ([^>]*?)\/>/g)].map((m) => m[1]))

  it("has one verified filter, for links only", () => {
    expect(filters).toHaveLength(1)
    expect(filters[0]).toContain("android.intent.action.VIEW")
    expect(filters[0]).toContain("android.intent.category.BROWSABLE")
  })

  it("asks only for our own site, over https", () => {
    expect(data).toHaveLength(1)
    expect(data[0]).toContain('android:scheme="https"')
    expect(data[0]).toContain(`android:host="${BRAND.domain}"`)
    expect(LIVE_APP_URL).toBe(`https://${BRAND.domain}`)
  })

  it("asks for the email-link path and no other, never a whole-site prefix", () => {
    const paths = [...data[0].matchAll(/android:path="([^"]+)"/g)].map((m) => m[1])
    const followed = [...read("mobile/android/app/src/main/java/com/tenkdaysclub/app/AppLink.java").matchAll(/Arrays\.asList\(([^)]*)\)/g)]
      .flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((p) => p[1]))
    expect(paths).toEqual(["/auth/confirm"])
    expect(followed).toEqual(paths)
    expect(data[0]).not.toMatch(/pathPrefix|pathPattern|pathAdvancedPattern/)
  })
})
