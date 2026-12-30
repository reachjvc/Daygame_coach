/**
 * "WHO YOU ARE NOW" (tool `identity`): one sentence, said once each morning. Code: src/quit/page/js/24-identity.js.
 */
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.clock.setFixedTime(new Date("2026-12-10T09:00:00"))
  await page.goto("/quit")
  // three days into quitting vapes, on the tool's screen, with answers kept on this phone
  await page.evaluate(() => {
    localStorage.setItem("qfmode", "phone")
    localStorage.setItem("qf4", JSON.stringify({ rv: 2, amtDone: true, add: "nicotine", prods: ["vape"], start: "2026-12-07", at: "who", tool: "identity" }))
  })
  await page.reload()
})

test("@phone the sentence said this morning is still there on the next visit", async ({ page }) => {
  await page.getByRole("button", { name: "I don't vape.", exact: true }).click()
  await page.getByRole("button", { name: "Yes, that's me today" }).click()
  await expect(page.getByText("Said today.")).toBeVisible()
  await page.reload()
  await expect(page.getByRole("heading", { name: "I don't vape." })).toBeVisible()
  await expect(page.getByText("Said today.")).toBeVisible()
})

test("@phone he can use a sentence in his own words", async ({ page }) => {
  await page.getByPlaceholder("I am…").fill("I am a free man.")
  await page.getByRole("button", { name: "Use this" }).click()
  await expect(page.getByRole("heading", { name: "I am a free man." })).toBeVisible()
})
