// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { forgetSessionInThisBrowser } from "@/src/db/authCookies"
import { SCOPE_COOKIE } from "@/src/shared/siteScope"

/** Log Out drops the links to the whole site with the session (src/shared/siteScope.ts). */
describe("ending the session in this browser", () => {
  afterEach(() => {
    document.cookie = `${SCOPE_COOKIE}=; Max-Age=0; path=/`
  })

  it("drops the whole-site mark", () => {
    document.cookie = `${SCOPE_COOKIE}=full; path=/`
    forgetSessionInThisBrowser()
    expect(document.cookie).not.toContain(`${SCOPE_COOKIE}=`)
  })
})
