/**
 * TOOLS FOR QUITTING: THE HERO (2026-12-19).
 *
 * His ask on the Hero upgrades round 2 page: "the hero page looks very awesome. Lets put that into the live tool."
 * His picks there and on round 1: the forge as the level-up moment, a name per level in the strip, the next look as an
 * outline at its end, a hall of heroes, a craving monster. Built in the prototype's
 * `hero10/` files; the page is `public/quit-tool.html`.
 * Later the same day: "lets upgrade him faster, and have lvl 8 be 30 days, 9 be 100 days and lvl 10 be 1 year", and his
 * pick: levels 2 to 7 come from the tools (level 3 after the first one, 7 when every tool is done).
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

const open = async (page: Page) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => sessionStorage.setItem("quit-offer", "1"))   // no save offer over the screens
  await page.goto("/quit")
}

test("@phone the level strip shows the level number, no level name, and the next look", async ({ page }) => {
  await open(page)
  const strip = page.getByRole("button", { name: /^Your heroes/ })
  await expect(strip).toContainText("Level 1")
  await expect(strip).not.toContainText("Recruit")   // his ask, 19 Dec: no level names, only "Level 2" and so on
  await expect(strip.locator(".w-nx svg")).toBeVisible()
})

test("@phone a tap on the strip opens Your heroes: ten looks, the locked ones say what unlocks them", async ({ page }) => {
  await open(page)
  await page.getByRole("button", { name: /^Your heroes/ }).click()
  const hall = page.getByRole("dialog", { name: "Your heroes" })
  await expect(hall).toBeVisible()
  await expect(hall.locator(".hx-hc")).toHaveCount(10)
  await expect(hall.getByText("1 year clean")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(hall).toBeHidden()
})

test("@phone Your heroes gives a number of tools for every tool level, never NaN", async ({ page }) => {
  await open(page)
  await page.getByRole("button", { name: /^Your heroes/ }).click()
  const hall = page.getByRole("dialog", { name: "Your heroes" })
  await expect(hall.locator(".hx-hc").nth(5)).toContainText(/\d+ tools done/)   // level 6
  await expect(hall).not.toContainText("NaN")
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
  const forge = page.getByRole("dialog", { name: "Level up: level 2" })
  await expect(forge).toBeVisible({ timeout: 15000 })
  await forge.click()
  await expect(forge).toBeHidden()
  await expect(page.getByRole("button", { name: /^Your heroes/ })).toContainText("Level 2")
})

/** Jump to the map, then mark the first `tools` open tools done and day 1 `days` days ago; reload. Reduced motion: the level, not the moment. */
async function progress(page: Page, tools: number | "all", days: number) {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await open(page)
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="menu"]')?.click())
  await expect(page.locator("#app [data-tool]").first()).toBeAttached()
  await page.evaluate(([tools, days]) => {
    const ids = [...new Set([...document.querySelectorAll<HTMLElement>("#app [data-tool]")].map((e) => e.dataset.tool!))]
    const a = JSON.parse(localStorage.getItem("qf4") || "{}")
    a.seen = {}
    ids.slice(0, tools === "all" ? ids.length : tools).forEach((id) => { a.seen[id] = true })
    const d = new Date(); d.setDate(d.getDate() - days); a.start = days ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "" // his day, not UTC's (red between 00:00 and 01:00 CET)
    localStorage.setItem("qf4", JSON.stringify(a))
    // the XP of the start steps this test jumped past (why, how much, the price)
    const w = JSON.parse(localStorage.getItem("qfw3") || "{}")
    w.got = Object.assign(w.got || {}, { why: true, qamt: true, qcost: true })
    localStorage.setItem("qfw3", JSON.stringify(w))
  }, [tools, days] as const)
  await page.reload()
  return page.getByRole("button", { name: /^Your heroes/ })
}

test("@phone the first tool done makes level 3", async ({ page }) => {
  const strip = await progress(page, 1, 0)
  await expect(strip).toContainText("Level 3")
})

test("@phone every tool done makes level 7, and the strip counts toward 30 clean days", async ({ page }) => {
  const strip = await progress(page, "all", 10)
  await expect(strip).toContainText("Level 7")
  await expect(strip).toContainText("Day 10 / 30")
})

test("@phone 30 clean days make level 8 before every tool is done", async ({ page }) => {
  const strip = await progress(page, 1, 30)
  await expect(strip).toContainText("Level 8")
  await expect(strip).toContainText("Day 30 / 100")
})

test("@phone a craving ridden out shows him beating the monster, counted once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await open(page)
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sosmore"]')?.click())
  await page.getByRole("button", { name: "Gone", exact: true }).click()
  await page.getByRole("button", { name: "Count it as ridden out" }).click()
  await expect(page.getByRole("img", { name: /Cravings ridden out: 1\.$/ })).toBeVisible()
  await expect(page.getByRole("button", { name: "Count it as ridden out" })).toHaveCount(0)
})

// Seen 21 Dec on a phone: scrolling the quit page slid the hero and its replay button over the top bar.
test("@phone on a short phone, the top bar stays on top of the scene when the page scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 520 })
  await page.goto("/quit")
  await expect(page.getByRole("heading", { name: "What do you want to quit?" })).toBeVisible()
  // not mouse.wheel: the iPhone lane (mobile WebKit) has no mouse wheel
  await page.evaluate(() => window.scrollTo(0, 400))
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  const covered = await page.evaluate(() => {
    const bar = document.querySelector(".ahead")!.getBoundingClientRect()
    const xs = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => bar.left + bar.width * f)
    return xs.filter((x) => !document.elementFromPoint(x, bar.top + bar.height / 2)?.closest(".ahead")).length
  })
  expect(covered).toBe(0)
})
