/**
 * "YOUR SWAPS" ON /quit (tool `swaps`; source src/quit/page/js/23-swaps-gate.js).
 *
 * His pick (21 Dec, "Quit world, round 2", proposal 1): the 80% exercise gets a place of its own, right after the If-then
 * plan. Screen 1: for what it gives him, he picks what could give him most of it. Screen 2: what he will do when a craving
 * comes, which Craving now? shows him.
 *
 * The page keeps its answers under the storage key "qf4"; `rv: 2` marks the ratings as the current 1-5 scale.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

/** Open screen `at` of Your swaps as a nicotine user with the answers in `extra`. */
async function openSwaps(page: Page, at: "swaps" | "swthen", extra: Record<string, unknown> = {}) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.goto("/quit")
  const answers = { add: "nicotine", prods: ["vape"], amtDone: true, rv: 2, rate: { relax: 5 }, at, tool: "swaps", ...extra }
  await page.evaluate((a) => localStorage.setItem("qf4", JSON.stringify(a)), answers)
  await page.reload()
  return page.locator("#app")
}

test("@phone Your swaps comes right after the If-then plan in the list of steps", async ({ page }) => {
  await openSwaps(page, "swaps", { at: "menu", tool: null })
  const ids = await page.locator("#app .w-list .mrow[data-tool]").evaluateAll((l) => l.map((r) => (r as HTMLElement).dataset.tool))
  expect(ids.indexOf("swaps")).toBe(ids.indexOf("ifthen") + 1)
})

test("@phone a way picked on Your swaps is kept after a reload", async ({ page }) => {
  const app = await openSwaps(page, "swaps")
  await expect(app.getByRole("heading", { name: "What gives you most of it?" })).toBeVisible()
  const way = app.locator(".pp-gap .chip").first()
  const words = await way.textContent()
  await way.click()
  await page.reload()
  await expect(app.locator(".pp-gap .chip", { hasText: words! })).toHaveAttribute("aria-pressed", "true")
})

// His note, 25 Dec: "they should not go to beliefs now ... show the prioritized beliefs + let them write anything additional out".
test("@phone with no belief rated, Your swaps lets him write his own instead of sending him to Beliefs", async ({ page }) => {
  const app = await openSwaps(page, "swaps", { rate: {} })
  await expect(app.getByRole("button", { name: "Go to Beliefs" })).toHaveCount(0)
  await app.locator(".sw-more input").fill("Cold shower")
  await page.reload()
  await expect(app.locator(".sw-more input")).toHaveValue("Cold shower")
})

test("@phone Your swaps shows his top beliefs, each with a line of his own that is kept", async ({ page }) => {
  const app = await openSwaps(page, "swaps", { rate: { relax: 5, focus: 4 } })
  await expect(app.locator(".sw-sub .pp-subb")).toHaveCount(2)
  await app.locator(".pp-gap .sw-own").first().fill("Ten push-ups")
  await page.reload()
  await expect(app.locator(".pp-gap .sw-own").first()).toHaveValue("Ten push-ups")
})

// His note, 26 Dec: "we also dont need 2 times the (input your own + anything else)".
test("@phone Your swaps has one line to write on, not two", async ({ page }) => {
  const app = await openSwaps(page, "swaps", { add: "gaming", prods: [], rate: { escape: 5, reward: 5 } })
  await expect(app.getByRole("textbox")).toHaveCount(1)
})

test("@phone an extra line he wrote before is still there to change", async ({ page }) => {
  const app = await openSwaps(page, "swaps", { swapMore: "Call my brother" })
  await expect(app.locator(".sw-more input")).toHaveValue("Call my brother")
})

// His note, 26 Dec: "we need more that are not just exercise".
test("@phone More ideas shows other ways, and a way picked there is in view when he comes back", async ({ page }) => {
  const app = await openSwaps(page, "swaps", { add: "gaming", prods: [], rate: { escape: 5 } })
  const ways = app.locator(".pp-gap .chip")
  const before = await ways.allTextContents()
  await app.getByRole("button", { name: "More ideas" }).click()
  const after = await ways.allTextContents()
  expect(after.filter((w) => before.includes(w))).toEqual([])
  await ways.first().click()
  await page.reload()
  await expect(app.getByRole("button", { name: after[0] })).toHaveAttribute("aria-pressed", "true")
})

// His note, 21 Dec: "the 'then i will' should be part of the 80% exercise".
test("@phone Your swaps asks what he will do when a craving comes, and Craving now? shows it", async ({ page }) => {
  const app = await openSwaps(page, "swthen")
  await expect(app.getByRole("heading", { name: "When a craving comes" })).toBeVisible()
  await app.getByRole("button", { name: "Go for a short walk" }).click()
  await app.locator(".pp-then input").fill("Call my brother")
  await page.reload()
  await expect(app.getByRole("button", { name: "Go for a short walk" })).toHaveAttribute("aria-pressed", "true")
  await expect(app.locator(".pp-then input")).toHaveValue("Call my brother")
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sos"]')!.click())
  await expect(app.locator(".wx-mine")).toContainText("Then: Go for a short walk · Call my brother")
})

test("@phone both screens of Your swaps fit one phone screen, on small phones", async ({ page }) => {
  const tooTall: string[] = []
  for (const ph of [{ w: 320, h: 568 }, { w: 360, h: 640 }]) {
    await page.setViewportSize({ width: ph.w, height: ph.h })
    for (const at of ["swaps", "swthen"] as const) {
      await openSwaps(page, at, { rate: { relax: 5, cope: 5, focus: 4 } })
      await expect(page.locator("#app .foot")).toBeVisible()
      const over = await page.evaluate(() => Math.ceil(document.querySelector("#app .foot")!.getBoundingClientRect().bottom + window.scrollY - window.innerHeight))
      if (over > 0) tooTall.push(`${at} ${ph.w}x${ph.h}: ${over}px too tall`)
    }
  }
  expect(tooTall).toEqual([])
})
