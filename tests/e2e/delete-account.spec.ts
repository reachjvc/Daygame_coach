import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, signIn, type Credentials } from "./fixtures/test"
import { stackAdmin } from "./fixtures/stack"
import { ROUTES } from "@/src/shared/routes"

/**
 * DELETE MY ACCOUNT, the way a person does it (Plans/app.md, step 5b; both app
 * stores require it). On a throwaway account: this test ends it.
 */
/** Signs in and waits for Home: sign-in passes a redirect page that would otherwise move the page after we open You. */
async function openYou(page: Page, account: Credentials) {
  await signIn(page, account)
  await expect(page).toHaveURL(new RegExp(`${ROUTES.dashboard}$`))
  await page.goto(ROUTES.settings)
}

test.describe("deleting your account", { tag: ["@phone"] }, () => {
  test.use({ storageState: SIGNED_OUT })

  test("You → Delete my account → type DELETE: the account is gone and you are signed out", async ({ page, throwawayAccount }) => {
    await openYou(page, throwawayAccount)

    await page.getByTestId("delete-account-open").click()
    await expect(page.getByTestId("delete-account-backups")).toContainText("backup copies")
    const confirm = page.getByTestId("delete-account-confirm")
    await expect(confirm).toBeDisabled()
    await page.getByTestId("delete-account-word").fill("DELETE")
    await confirm.click()

    await expect(page).toHaveURL(/\/$/)
    const { data } = await stackAdmin().auth.admin.getUserById(throwawayAccount.id)
    expect(data.user).toBeNull()
    await page.goto(ROUTES.dashboard)
    await expect(page).toHaveURL(/\/auth\/login/)
  })

  test("closing the box keeps the account", async ({ page, throwawayAccount }) => {
    await openYou(page, throwawayAccount)

    await page.getByTestId("delete-account-open").click()
    await page.getByRole("button", { name: "Keep my account" }).click()

    await expect(page.getByTestId("delete-account-confirm")).toBeHidden()
    const { data } = await stackAdmin().auth.admin.getUserById(throwawayAccount.id)
    expect(data.user).not.toBeNull()
  })

  test("the how-to page opens without an account", async ({ page }) => {
    await page.goto("/delete-account")
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Delete your")
    await expect(page.getByText("backup copies")).toContainText("deleted again")
  })
})
