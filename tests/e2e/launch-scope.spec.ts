import { test, expect, SIGNED_OUT } from "./fixtures/test"
import type { BrowserContext, Page } from "@playwright/test"
import { ROUTES } from "@/src/shared/routes"
import { inLaunchScope, SCOPE_COOKIE, SWITCH_COOKIE } from "@/src/shared/siteScope"

/**
 * THE LAUNCH SITE, AS A VISITOR SEES IT (src/shared/siteScope.ts): the quit
 * tools and the Time Log, nothing else. The test server shows the whole site
 * (SITE_SCOPE=full in playwright.config.ts); this browser asks for the launch
 * site with the cookie, which is what every visitor in production gets.
 */
async function asVisitor(context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: SCOPE_COOKIE, value: "launch", url: baseURL ?? "http://localhost" }])
}

/** Every link on the page a person can see that stays on this site. */
async function visibleOwnLinks(page: Page): Promise<string[]> {
  return page.locator("a[href^='/']:visible").evaluateAll((links) => links.map((a) => new URL((a as HTMLAnchorElement).href).pathname))
}

test.describe("signed out", { tag: ["@phone"] }, () => {
  test.use({ storageState: SIGNED_OUT })
  test.beforeEach(async ({ context, baseURL }) => asVisitor(context, baseURL))

  test("the front page opens the quit tools with one tap", async ({ page }) => {
    await page.goto("/")
    await page.getByTestId("front-start").click()
    await expect(page).toHaveURL(new RegExp(`${ROUTES.quit}$`))
  })

  test("the front page fits one screen, on a small phone too", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await page.goto("/")
    await expect(page.getByTestId("front-start")).toBeVisible()
    const over = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
    expect(over).toBeLessThanOrEqual(0)
  })

  test("the front page's film ends on the headline", async ({ page }) => {
    await page.goto("/")
    await page.getByTestId("front-break").click()
    await expect(page.getByRole("button", { name: "Play again" })).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Quit for good.")
  })

  test("every top of the front page fits one small screen and links only to open pages", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await page.goto("/")
    for (const place of ["dating", "life", "quit"]) {
      await page.getByTestId(`front-tab-${place}`).click()
      await expect(page.getByTestId(`front-place-${place}`)).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0)
      for (const href of await visibleOwnLinks(page)) expect(inLaunchScope(href), href).toBe(true)
    }
  })

  test("the front page links only to pages in the launch site", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByTestId("front-start")).toBeVisible()
    for (const href of await visibleOwnLinks(page)) expect(inLaunchScope(href), href).toBe(true)
  })

  test("a page outside it, like Prices, sends you to the front page", async ({ page }) => {
    await page.goto(ROUTES.pricing)
    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe("signed in", { tag: ["@phone"] }, () => {
  test.beforeEach(async ({ context, baseURL }) => asVisitor(context, baseURL))

  test("Home shows two tiles: Tools for quitting and Time Log", async ({ page }) => {
    await page.goto(ROUTES.dashboard)
    await expect(page.getByTestId("home-tiles").locator("a:visible")).toHaveCount(2)
    await expect(page.getByTestId("home-tile-quit-nicotine")).toBeVisible()
    await expect(page.getByTestId("home-tile-time")).toBeVisible()
  })

  for (const where of [ROUTES.dashboard, ROUTES.settings, ROUTES.time]) {
    test(`${where} links only to pages in the launch site`, async ({ page }) => {
      await page.goto(where)
      await expect(page.locator("main")).toBeVisible()
      for (const href of await visibleOwnLinks(page)) expect(inLaunchScope(href), href).toBe(true)
    })
  }

  test("a page outside it, like the plan, sends you Home", async ({ page }) => {
    await page.goto(ROUTES.plan)
    await expect(page).toHaveURL(new RegExp(`${ROUTES.dashboard}$`))
  })
})

/** The owner's switch between his view and the visitor's. The mark is what the proxy gives a listed account. */
test.describe("the owner's switch", { tag: ["@phone"] }, () => {
  test("turns Home into what a visitor sees, and back", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: SWITCH_COOKIE, value: "1", url: baseURL ?? "http://localhost" }])
    await page.goto(ROUTES.dashboard)
    await expect(page.getByTestId("home-tile-visitors")).toBeVisible()

    await page.getByTestId("view-switch").click()
    await expect(page.getByTestId("view-switch")).toHaveText("Visitor view")
    await expect(page.getByTestId("home-tiles").locator("a:visible")).toHaveCount(2)

    await page.getByTestId("view-switch").click()
    await expect(page.getByTestId("view-switch")).toHaveText("My view")
    await expect(page.getByTestId("home-tile-visitors")).toBeVisible()
  })

  test("is not drawn for anyone else", async ({ page }) => {
    await page.goto(ROUTES.dashboard)
    await expect(page.getByTestId("home-tiles")).toBeVisible()
    await expect(page.getByTestId("view-switch")).toHaveCount(0)
  })
})
