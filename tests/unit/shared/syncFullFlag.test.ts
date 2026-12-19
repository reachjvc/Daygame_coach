// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { SCOPE_COOKIE, syncFullFlag } from "@/src/shared/siteScope"

/**
 * After a move inside the site (signing in ends with one), the page asks the
 * cookie again, so the links to the whole site show without a reload.
 */
describe("the whole-site mark, asked again after a move", () => {
  afterEach(() => {
    document.cookie = `${SCOPE_COOKIE}=; Max-Age=0; path=/`
    document.documentElement.removeAttribute("data-full")
  })

  it("shows the links once the cookie says so", () => {
    document.cookie = `${SCOPE_COOKIE}=full; path=/`
    syncFullFlag()
    expect(document.documentElement.hasAttribute("data-full")).toBe(true)
  })

  it("hides them once the cookie is gone", () => {
    document.documentElement.setAttribute("data-full", "")
    syncFullFlag()
    expect(document.documentElement.hasAttribute("data-full")).toBe(false)
  })
})
