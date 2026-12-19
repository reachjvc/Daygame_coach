import { test, expect, SIGNED_OUT } from "./fixtures/test"
import { ROUTES } from "@/src/shared/routes"
import { APP_UA_MARK } from "@/src/native/appMode"

/**
 * THE PHONE APP AND THE WEBSITE ARE THE SAME PAGES, with the few differences
 * listed in src/native/appDifferences.ts (Plans/app.md). The unit test there
 * checks the list matches the code; these check, in a real browser, that the
 * switch works: inside the app only the launch site shows (src/shared/siteScope.ts),
 * whoever is signed in.
 *
 * The app is told apart by its browser name (capacitor.config.ts adds
 * APP_UA_MARK), so a test "is the app" by using that name.
 */
const APP_UA = `Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 ${APP_UA_MARK}`

test.describe("front page, signed out", { tag: ["@phone"] }, () => {
  test.use({ storageState: SIGNED_OUT })

  test("on the whole website it shows all three doors", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByTestId("door-life")).toBeVisible()
    await expect(page.getByTestId("door-quit")).toBeVisible()
    await expect(page.getByTestId("door-dating")).toBeVisible()
  })

  test.describe("in the app, where an account comes first (his Q5)", () => {
    test.use({ userAgent: APP_UA })

    test("the front page sends you to sign-up", async ({ page }) => {
      await page.goto("/")
      await expect(page).toHaveURL(/\/auth\/sign-up$/)
    })

    test("a quit tool sends you to sign-up", async ({ page }) => {
      await page.goto(ROUTES.quit)
      await expect(page).toHaveURL(/\/auth\/sign-up$/)
    })

    test("the log-in page opens", async ({ page }) => {
      await page.goto("/auth/login")
      await expect(page).toHaveURL(/\/auth\/login$/)
    })
  })
})

test.describe("Home, signed in", { tag: ["@phone"] }, () => {
  // The test server shows the whole site (SITE_SCOPE=full); the launch site a visitor sees: launch-scope.spec.ts.
  test("on the whole website the Dating tile shows beside the Quit tile", async ({ page }) => {
    await page.goto(ROUTES.dashboard)
    await expect(page.getByTestId("home-tile-dating")).toBeVisible()
    await expect(page.getByTestId("home-tile-quit-nicotine")).toBeVisible()
  })

  test.describe("in the app", () => {
    test.use({ userAgent: APP_UA })

    test("only the core tiles show: Tools for quitting and Time Log (his Q4; beliefs moved inside the quit tools 2026-12-16)", async ({ page }) => {
      await page.goto(ROUTES.dashboard)
      const tiles = page.getByTestId("home-tiles").locator("a:visible")
      await expect(tiles).toHaveCount(2)
      for (const id of ["quit-nicotine", "time"]) {
        await expect(page.getByTestId(`home-tile-${id}`)).toBeVisible()
      }
    })

    test("You shows no Dating section", async ({ page }) => {
      await page.goto(ROUTES.settings)
      await expect(page.getByTestId("delete-account")).toBeVisible()
      await expect(page.getByTestId("you-dating")).toBeHidden()
    })

    test("the signed-in front page sends you to Home", async ({ page }) => {
      await page.goto("/")
      await expect(page).toHaveURL(new RegExp(`${ROUTES.dashboard}$`))
    })
  })
})

test.describe("You (settings), signed in", { tag: ["@phone"] }, () => {
  test("on the website the Training card shows", async ({ page }) => {
    await page.goto(ROUTES.settings)
    await expect(page.getByTestId("training-card")).toBeVisible()
  })

  test.describe("in the app", () => {
    test.use({ userAgent: APP_UA })

    test("the Training card (weights and plates) is not offered: it is not core", async ({ page }) => {
      await page.goto(ROUTES.settings)
      await expect(page.getByTestId("profile-user-email")).toBeVisible()
      await expect(page.getByTestId("training-card")).toBeHidden()
    })
  })
})
