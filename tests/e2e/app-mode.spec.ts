import { test, expect, SIGNED_OUT } from "./fixtures/test"
import { ROUTES } from "@/src/shared/routes"
import { APP_UA_MARK } from "@/src/native/appMode"

/**
 * THE PHONE APP AND THE WEBSITE ARE THE SAME PAGES, with the few differences
 * listed in src/native/appDifferences.ts (Plans/app.md). The unit test there
 * checks the list matches the code; these check, in a real browser, that the
 * switch works: inside the app the parts outside the core are hidden, and on
 * the website nothing changes.
 *
 * The app is told apart by its browser name (capacitor.config.ts adds
 * APP_UA_MARK), so a test "is the app" by using that name.
 */
const APP_UA = `Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 ${APP_UA_MARK}`

test.describe("front page, signed out", { tag: ["@phone"] }, () => {
  test.use({ storageState: SIGNED_OUT })

  test("on the website it shows all three doors", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByTestId("door-life")).toBeVisible()
    await expect(page.getByTestId("door-quit")).toBeVisible()
    await expect(page.getByTestId("door-dating")).toBeVisible()
  })

  test.describe("in the app", () => {
    test.use({ userAgent: APP_UA })

    test("it shows only the quit door", async ({ page }) => {
      await page.goto("/")
      await expect(page.getByTestId("door-quit")).toBeVisible()
      await expect(page.getByTestId("door-life")).toBeHidden()
      await expect(page.getByTestId("door-dating")).toBeHidden()
    })
  })
})

test.describe("Home, signed in", { tag: ["@phone"] }, () => {
  test("on the website the Dating tile shows and the app-only Quit tile does not", async ({ page }) => {
    await page.goto(ROUTES.dashboard)
    await expect(page.getByTestId("home-tile-dating")).toBeVisible()
    await expect(page.getByTestId("home-tile-quit-nicotine")).toBeHidden()
  })

  test.describe("in the app", () => {
    test.use({ userAgent: APP_UA })

    test("only the core tiles show: quit, Black Box, Time Log", async ({ page }) => {
      await page.goto(ROUTES.dashboard)
      const tiles = page.getByTestId("home-tiles").locator("a:visible")
      await expect(tiles).toHaveCount(3)
      for (const id of ["quit-nicotine", "black-box", "time"]) {
        await expect(page.getByTestId(`home-tile-${id}`)).toBeVisible()
      }
    })

    test("the signed-in front page sends you to Home", async ({ page }) => {
      await page.goto("/")
      await expect(page).toHaveURL(new RegExp(`${ROUTES.dashboard}$`))
    })
  })
})
