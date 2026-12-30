/** /withdraw: a buyer's way out of the coaching contract. Two steps, no log in, one phone screen. The route is replaced, so no email goes out. */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 320, height: 568 } })

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)

async function fill(page: Page, status: number, receipt = true) {
  await page.route("**/api/quit/coach/withdraw", (r) => r.fulfill({ status, contentType: "application/json", body: status === 200 ? JSON.stringify({ withdrawn: true, receipt }) : "{}" }))
  await page.goto("/withdraw")
  await page.getByLabel("Your name").fill("Sam Rivers")
  await page.getByLabel(/Your email/).fill("sam@example.com")
  await page.getByLabel("The day you paid").fill("2027-01-15")
}

test("@phone a buyer withdraws in two steps, each on one small phone screen", async ({ page }) => {
  await fill(page, 200)
  expect(await overflow(page), "the form").toBeLessThanOrEqual(0)
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page.locator("main")).toContainText("Sam Rivers")
  expect(await overflow(page), "the check").toBeLessThanOrEqual(0)
  await page.getByRole("button", { name: "Confirm withdrawal" }).click()
  await expect(page.getByTestId("withdraw-done")).toContainText("sam@example.com")
})

test("when it cannot be sent, he is told to email instead and can try again", async ({ page }) => {
  await fill(page, 503)
  await page.getByRole("button", { name: "Continue" }).click()
  await page.getByRole("button", { name: "Confirm withdrawal" }).click()
  await expect(page.getByRole("main").getByRole("alert").getByRole("link")).toHaveAttribute("href", /^mailto:support@/)
  await expect(page.getByRole("button", { name: "Confirm withdrawal" })).toBeEnabled()
})

test("when only his confirmation email failed, the page never says it is on its way", async ({ page }) => {
  await fill(page, 200, false)
  await page.getByRole("button", { name: "Continue" }).click()
  await page.getByRole("button", { name: "Confirm withdrawal" }).click()
  await expect(page.getByTestId("withdraw-done")).toContainText("did not go out")
})
