import { describe, expect, it } from "vitest"
import { TOOLS } from "@/components/navTabs"
import { APP_PAID_PAGES } from "@/src/native/appGate"
import { ROUTES } from "@/src/shared/routes"
import {
  everyoneSeesFull,
  hasFullCookie,
  FULL_ONLY,
  inLaunchScope,
  isFullAccount,
  switchView,
  LAUNCH_TOOLS,
  launchAttrs,
  scopeRedirect,
} from "@/src/shared/siteScope"

/**
 * THE LAUNCH SITE (src/shared/siteScope.ts): everyone sees the quit tools and
 * the Time Log; the rest opens only for the listed accounts.
 */
describe("which pages are in the launch site", () => {
  it.each(["/", "/quit", "/quit/anything", "/time", "/dashboard", "/settings", "/auth/login", "/auth/sign-up", "/privacy", "/delete-account"])(
    "%s is in",
    (page) => expect(inLaunchScope(page)).toBe(true),
  )

  it.each([ROUTES.plan, ROUTES.training, ROUTES.tracking, ROUTES.audit, ROUTES.procrastination, ROUTES.tools, ROUTES.life, ROUTES.dating, ROUTES.pricing, "/test", "/admin"])(
    "%s is out",
    (page) => expect(inLaunchScope(page)).toBe(false),
  )

  it("the front page lets in only itself, not every page below it", () => {
    expect(inLaunchScope("/plan")).toBe(false)
  })

  it("an address that only starts with the same letters is out", () => {
    expect(inLaunchScope("/timeline")).toBe(false)
  })

  it("nothing that sells or needs a paid plan is in, but the coaching pay page and its terms (closed until payments are set up)", () => {
    const coaching: readonly string[] = [ROUTES.coaching, ROUTES.terms]
    for (const page of coaching) expect(inLaunchScope(page), page).toBe(true)
    for (const page of APP_PAID_PAGES.filter((p) => !coaching.includes(p))) expect(inLaunchScope(page), page).toBe(false)
  })

  it("every launch tool's tile leads to a page in the launch site", () => {
    for (const id of LAUNCH_TOOLS) {
      const tool = TOOLS.find((t) => t.id === id)
      expect(tool, id).toBeDefined()
      expect(inLaunchScope(tool!.href), id).toBe(true)
    }
  })

  it("a tile outside the launch tools is marked for the whole site only", () => {
    expect(launchAttrs("training")).toEqual(FULL_ONLY)
    expect(launchAttrs("time")).toEqual({})
  })
})

describe("who sees the whole site", () => {
  it("a listed account does", () => {
    expect(isFullAccount("a1", "a1")).toBe(true)
  })

  it("an account in a list with spaces does", () => {
    expect(isFullAccount("b2", " a1 , b2 ")).toBe(true)
  })

  it("an unlisted account does not", () => {
    expect(isFullAccount("c3", "a1,b2")).toBe(false)
  })

  it("with the setting unset, nobody does", () => {
    expect(isFullAccount("a1", undefined)).toBe(false)
  })

  it("signed out, nobody does", () => {
    expect(isFullAccount(null, "a1")).toBe(false)
  })
})

describe("the tests' whole-site setting", () => {
  it("SITE_SCOPE=full shows everyone the whole site", () => {
    expect(everyoneSeesFull("full", undefined)).toBe(true)
  })

  it("a test asks for the launch site with the cookie", () => {
    expect(everyoneSeesFull("full", "launch")).toBe(false)
  })

  it("without SITE_SCOPE (production) the cookie opens nothing", () => {
    expect(everyoneSeesFull(undefined, "full")).toBe(false)
  })
})

describe("where a page outside the launch site sends you", () => {
  const out = ROUTES.plan

  it("signed in: Home", () => {
    expect(scopeRedirect(out, { signedIn: true, isPublic: false, full: false })).toBe(ROUTES.dashboard)
  })

  it("signed out, a public page: the front page", () => {
    expect(scopeRedirect(ROUTES.life, { signedIn: false, isPublic: true, full: false })).toBe("/")
  })

  it("signed out, a private page: nowhere yet, so log in comes first", () => {
    expect(scopeRedirect(out, { signedIn: false, isPublic: false, full: false })).toBeNull()
  })

  it("an account that sees the whole site: nowhere", () => {
    expect(scopeRedirect(out, { signedIn: true, isPublic: false, full: true })).toBeNull()
  })

  it("a page in the launch site: nowhere", () => {
    expect(scopeRedirect(ROUTES.time, { signedIn: true, isPublic: false, full: false })).toBeNull()
  })
})

describe("reading the whole-site mark", () => {
  it("finds it among other cookies", () => {
    expect(hasFullCookie("a=1; site_scope=full; b=2")).toBe(true)
  })

  it("finds it first in the list", () => {
    expect(hasFullCookie("site_scope=full")).toBe(true)
  })

  it("the launch value is not the mark", () => {
    expect(hasFullCookie("site_scope=launch")).toBe(false)
  })

  it("a cookie whose name only ends the same is not the mark", () => {
    expect(hasFullCookie("my_site_scope=full")).toBe(false)
  })
})

describe("the view a browser with the owner's switch is on", () => {
  it("his own", () => {
    expect(switchView("site_switch=1; site_scope=full")).toBe("full")
  })

  it("the visitor's", () => {
    expect(switchView("site_scope=launch; site_switch=1")).toBe("launch")
  })

  it("none without the switch, whatever the scope says", () => {
    expect(switchView("site_scope=full")).toBeNull()
  })
})
