/**
 * TOOLS FOR QUITTING: THE HERO (2026-12-19).
 *
 * His ask on the Hero upgrades round 2 page: "the hero page looks very awesome. Lets put that into the live tool."
 * His picks there and on round 1: the forge as the level-up moment, a name per level in the strip, the next look as an
 * outline at its end, levels 6 to 10 from clean days, a hall of heroes, a craving monster. Built in the prototype's
 * `hero10/` files; the page is `public/quit-tool.html`.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

const open = async (page: Page) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => sessionStorage.setItem("quit-offer", "1"))   // no save offer over the screens
  await page.goto("/quit")
}

test("@phone the level strip names the level and shows the next look", async ({ page }) => {
  await open(page)
  const strip = page.getByRole("button", { name: /^Your heroes/ })
  await expect(strip).toContainText("Lv 1")
  await expect(strip).toContainText("Recruit")
  await expect(strip.locator(".w-nx svg")).toBeVisible()
})

test("@phone a tap on the strip opens Your heroes: ten looks, the locked ones say what unlocks them", async ({ page }) => {
  await open(page)
  await page.getByRole("button", { name: /^Your heroes/ }).click()
  const hall = page.getByRole("dialog", { name: "Your heroes" })
  await expect(hall).toBeVisible()
  await expect(hall.locator(".hx-hc")).toHaveCount(10)
  await expect(hall.getByText("365 clean days")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(hall).toBeHidden()
})

test("@phone reaching level 2 plays the forge, and a tap skips it", async ({ page }) => {
  await open(page)
  const app = page.locator("#app")
  // The warrior walks between screens and Next waits for him, so each step taps Next until the next screen is there.
  const nextUntil = async (shown: ReturnType<Page["locator"]>) =>
    expect(async () => {
      if (await shown.isVisible()) return
      await app.getByRole("button", { name: /^Next/ }).click({ timeout: 5000 })
      await expect(shown).toBeVisible({ timeout: 3000 })
    }).toPass({ timeout: 30000 })
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await app.locator(".tile", { hasText: "Cigarettes" }).click()
  await nextUntil(app.getByRole("button", { name: "It is affecting my health" }))
  await app.getByRole("button", { name: "It is affecting my health" }).click()
  await nextUntil(app.getByRole("heading", { name: "What do you spend on it?" }))
  await nextUntil(app.getByRole("button", { name: "See your tools" }))
  const forge = page.getByRole("dialog", { name: "Level 2: Squire" })
  await expect(forge).toBeVisible({ timeout: 15000 })
  await forge.click()
  await expect(forge).toBeHidden()
  await expect(page.getByRole("button", { name: /^Your heroes/ })).toContainText("Squire")
})

test("@phone every tool done and 10 clean days make level 7", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })   // the level, not the moment
  await open(page)
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="menu"]')?.click())
  await expect(page.locator("#app [data-tool]").first()).toBeAttached()
  await page.evaluate(() => {
    const a = JSON.parse(localStorage.getItem("qf4") || "{}")
    a.seen = a.seen || {}
    document.querySelectorAll<HTMLElement>("#app [data-tool]").forEach((e) => { a.seen[e.dataset.tool!] = true })
    const d = new Date(); d.setDate(d.getDate() - 10); a.start = d.toISOString().slice(0, 10)
    localStorage.setItem("qf4", JSON.stringify(a))
    // the XP of the start steps this test jumped past (why, how much, the price)
    const w = JSON.parse(localStorage.getItem("qfw3") || "{}")
    w.got = Object.assign(w.got || {}, { why: true, qamt: true, qcost: true })
    localStorage.setItem("qfw3", JSON.stringify(w))
  })
  await page.reload()
  const strip = page.getByRole("button", { name: /^Your heroes/ })
  await expect(strip).toContainText("Lv 7")
  await expect(strip).toContainText("Flamebearer")
  await expect(strip).toContainText("Day 10 / 30")
})

test("@phone a craving ridden out shows him beating the monster, counted once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await open(page)
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sosmore"]')?.click())
  const gone = page.locator("#app").getByRole("button", { name: /^Gone, or almost/ })
  await gone.click()
  await expect(page.getByRole("img", { name: /Cravings ridden out: 1\.$/ })).toBeVisible()
  await expect(gone).toBeDisabled()
})
