/**
 * "HOW PEOPLE QUIT" ON /quit (tool `how`, screen `hope`; source SCR.hope in src/quit/page/js/20-screens.js, words in
 * src/quit/page/data/how.json).
 *
 * His note (25 Dec): "here is a cigarette fact, but i had chosen vaping ... it is fine to have something about
 * cigarettes, but only on the few relevant ones for cigarettes". So smoking facts show only to someone who smokes.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

async function openHow(page: Page, prods: string[]) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => sessionStorage.setItem("quit-offer", "1"))
  await page.goto("/quit")
  await page.evaluate((p) => localStorage.setItem("qf4", JSON.stringify({ add: "nicotine", prods: p, amtDone: true, rv: 2, at: "hope", tool: "how" })), prods)
  await page.reload()
  return page.locator("#app")
}

test("@phone someone who only vapes sees no smoking facts on How people quit", async ({ page }) => {
  const app = await openHow(page, ["vape"])
  await expect(app.getByRole("heading", { level: 2 })).toHaveText("Most people hooked on nicotine get free of it")
  await expect(app).not.toContainText(/smok|cigarette/i)
  await expect(app).toContainText("young vapers")
})

test("@phone a smoker still sees the smoking facts on How people quit", async ({ page }) => {
  const app = await openHow(page, ["cigarettes"])
  await expect(app.getByRole("heading", { level: 2 })).toHaveText("More people have quit than still smoke")
  await expect(app).toContainText("About 10 years")
  await expect(app).not.toContainText("young vapers")
})
