import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"
import { TOOLS } from "@/components/navTabs"
import { APP_PAID_PAGES, APP_WEB_ONLY, appGate, isPaidPage } from "@/src/native/appGate"
import { ROUTES } from "@/src/shared/routes"

/**
 * THE APP SELLS NOTHING (his Q2; Plans/app.md "Selling"). A page that sells,
 * shows prices or needs a paid plan must not open inside the app, even for a
 * member who paid on the website. These tests find such pages in the code, so
 * a new one that nobody covered fails here.
 */
const ROOT = join(__dirname, "../../..")
const FOLDERS = ["app", "src", "lib", "components"]

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}

/** The address a page file answers at: its folder, without route groups. A dynamic part ends the address. */
function routeOf(file: string): string {
  const parts = relative(join(ROOT, "app"), file).split("/").slice(0, -1).filter((p) => !/^\(.*\)$/.test(p))
  const fixed = parts.slice(0, parts.findIndex((p) => p.startsWith("[")) === -1 ? parts.length : parts.findIndex((p) => p.startsWith("[")))
  return "/" + fixed.join("/")
}

const inApp = (pathname: string) => appGate(pathname, true)

describe("the phone app shows no page that sells or needs a paid plan", () => {
  it("sends every listed paid page, and anything below it, to the plain screen", () => {
    for (const page of APP_PAID_PAGES) {
      expect(inApp(page), page).toBe(APP_WEB_ONLY)
      expect(inApp(`${page}/anything/below`), page).toBe(APP_WEB_ONLY)
    }
  })

  it("covers every tool that is not free for everyone (preview or paid)", () => {
    const notFree = TOOLS.filter((t) => t.access !== "open").map((t) => t.href)
    expect(notFree.length).toBeGreaterThan(0)
    for (const href of notFree) expect(isPaidPage(href), href).toBe(true)
  })

  it("covers every page that checks for a paid plan or draws the prices", () => {
    const sellers = files(join(ROOT, "app"))
      .filter((f) => /\/page\.tsx$/.test(f) && !f.includes("/app/test/"))
      .filter((f) => /has_purchased|PAYWALL_HREF|PricingPage|CheckoutButton|\bPRODUCTS\b/.test(readFileSync(f, "utf8")))
      .map(routeOf)
    expect(sellers.length).toBeGreaterThan(0)
    for (const route of sellers) expect(isPaidPage(route), route).toBe(true)
  })

  it("has every file that reads a paid plan or opens Stripe on a list of known places", () => {
    // Each place either decides access for a page that is blocked above, or only reads the flag
    // (Home's lock badge, the You page's Billing tab, which the app hides). A new place fails here:
    // decide which it is, then add it.
    const known: Record<string, string> = {
      "app/(app)/coach/page.tsx": ROUTES.coach,
      "app/(app)/inner-game/page.tsx": ROUTES.innerGame,
      "src/scenarios/components/ScenariosPage.tsx": ROUTES.scenarios,
      "src/coaching/paymentService.ts": ROUTES.coaching,
      "src/hometab/tileAccess.ts": "reads the flag for Home's lock badge",
      "src/hometab/index.ts": "re-exports tileAccess",
      "src/hometab/components/HomePage.tsx": "reads the flag for Home's lock badge",
      "src/hometab/components/ToolsPage.tsx": "reads the flag for All tools' lock badge",
      "src/settings/config.ts": "Billing tab, hidden in the app",
      "src/settings/settingsService.ts": "Billing tab, hidden in the app",
      "src/settings/types.ts": "a type",
      "src/profile/types.ts": "a type",
      "src/db/types.ts": "a type",
      "src/db/profilesRepo.ts": "reads the flag",
    }
    const found = FOLDERS.flatMap((f) => files(join(ROOT, f)))
      .map((f) => relative(ROOT, f).replaceAll("\\", "/"))
      .filter((f) => !f.startsWith("app/test/"))
      .filter((f) => /has_purchased|checkout\.sessions|billingPortal|PAYWALL_HREF/.test(readFileSync(join(ROOT, f), "utf8")))
    expect(found.sort()).toEqual(Object.keys(known).sort())
    for (const route of Object.values(known)) if (route.startsWith("/")) expect(isPaidPage(route), route).toBe(true)
  })

  it("leaves the core pages open", () => {
    const core = [
      ROUTES.dashboard,
      ROUTES.quit,
      "/quit/anything",
      ROUTES.time,
      ROUTES.settings,
      ROUTES.scenarioPreferences,
      "/auth/login",
      "/auth/sign-up",
      "/privacy",
      "/delete-account",
      APP_WEB_ONLY,
    ]
    for (const page of core) expect(inApp(page), page).toBeNull()
  })

  it("sends a paid page to the plain screen only for a signed-in user; signed out still goes to sign-up", () => {
    expect(appGate(ROUTES.pricing, false)).toBe("/auth/sign-up")
    expect(appGate(ROUTES.coach, false)).toBeNull() // private page: the proxy asks for log in first
  })
})

describe("the plain screen", () => {
  const source = readFileSync(join(ROOT, "app/(app)/web-only/page.tsx"), "utf8")
  const text = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

  it("lives at the address the gate sends to", () => {
    expect(routeOf(join(ROOT, "app/(app)/web-only/page.tsx"))).toBe(APP_WEB_ONLY)
  })

  it("offers a way back Home", () => {
    expect(text).toContain("ROUTES.dashboard")
  })

  it("does not point anywhere to buy: no price, plan, payment or website link", () => {
    expect(text).not.toMatch(/pric|plan|buy|pay|subscri|purchase|upgrade|checkout|https?:|10kdaysclub|ROUTES\.(pricing|life|dating)/i)
  })
})
