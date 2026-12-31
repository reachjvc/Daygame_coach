/**
 * EVERY ADDICTION GETS ITS OWN WORDS ON /quit (the check of every addiction, 30 Dec 2026).
 *
 * Before: drinkers were asked "Did you use today?", some beliefs had no swaps at all, "Something else" was never asked
 * what it is, and "Talk to someone now" promised a number it did not show.
 * Words: src/quit/page/js/12-words.js. Talk to someone: src/quit/page/js/16-help-lines.js.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

async function openAt(page: Page, answers: Record<string, unknown>) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.route("**/api/quit/country", (r) => r.abort())
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.goto("/quit")
  await page.evaluate((a) => localStorage.setItem("qf4", JSON.stringify(a)), { amtDone: true, rv: 2, prods: [], ...answers })
  await page.reload()
  return page.locator("#app")
}

test("@phone the evening check-in asks in the words of his addiction", async ({ page }) => {
  const asked: Record<string, string> = {}
  for (const add of ["alcohol", "gambling", "phone"]) {
    const app = await openAt(page, { add, at: "checkinpm", tool: "hub" })
    asked[add] = (await app.getByText(/^Did you .* today\?$/).textContent()) ?? ""
  }
  expect(asked).toEqual({ alcohol: "Did you drink today?", gambling: "Did you gamble today?", phone: "Did you scroll today?" })
})

test("@phone a belief about a thrill has swaps to pick", async ({ page }) => {
  const app = await openAt(page, { add: "gambling", at: "swaps", tool: "swaps", rate: { buzz: 5 } })
  await expect(app.locator(".pp-gap .chip")).toHaveCount(4)
})

test("@phone Something else is called by the name he gives it, also after a reload", async ({ page }) => {
  const app = await openAt(page, { at: "pick" })
  await app.locator(".tile", { hasText: "Something else" }).click()
  await app.getByRole("textbox").fill("Energy drinks")
  await page.reload()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="swaps"]')!.click())
  await expect(app.getByText("Energy drinks give you something real.")).toBeVisible()
})

test("@phone Talk to someone asks Google for the help line that fits his addiction", async ({ page }) => {
  const asked: Record<string, string> = {}
  for (const add of ["alcohol", "gambling"]) {
    const app = await openAt(page, { add, at: "sos", tool: "sos" })
    await app.getByRole("button", { name: /^Talk to someone/ }).click()
    const href = await app.getByRole("link", { name: "Google my help line" }).getAttribute("href")
    const url = new URL(href ?? "")
    expect(url.origin).toBe("https://www.google.com")
    asked[add] = /wants to (.+?)\?/.exec(url.searchParams.get("q") ?? "")?.[1] ?? ""
  }
  expect(asked).toEqual({ alcohol: "quit drinking", gambling: "quit gambling" })
})

test("@phone Talk to someone fits a small phone without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const app = await openAt(page, { add: "alcohol", at: "sos", tool: "sos" })
  await app.getByRole("button", { name: /^Talk to someone/ }).click()
  await expect(app.getByText(/Call your local emergency number/)).toBeInViewport({ ratio: 1 })
  const over = await app.locator(".s2-panel").evaluate((p) => p.scrollHeight - p.clientHeight)
  expect(over).toBeLessThanOrEqual(0)
})
