/**
 * "UNTIL DAY 1" ON /quit (the last screen of "Your decision and quit date"; source src/quit/page/js/21-prep.js).
 *
 * His note (21 Dec): the list of small jobs before day 1 "needs to be much more comprehensive": "a reminder of their
 * reasons, reframes of their beliefs, their 80%". So each day before day 1 is a tab that shows the user's own answers:
 * his reasons and decision, the beliefs he rated highest with their answers, what gives him most of what it gave him.
 * Every tab fits one phone screen.
 *
 * The page keeps its answers under the storage key "qf4"; `rv: 2` marks the ratings as the current 1-5 scale.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

const inDays = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** Open "Until day 1" as a user who picked a quit date `days` away, with the answers in `extra`. */
async function openPrep(page: Page, extra: Record<string, unknown> = {}, days = 5) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.goto("/quit")
  const answers = { add: "nicotine", prods: ["vape"], amtDone: true, rv: 2, goal: "stop", when: "own", dateOwn: inDays(days), at: "prep", tool: "date", ...extra }
  await page.evaluate((a) => localStorage.setItem("qf4", JSON.stringify(a)), answers)
  await page.reload()
  await expect(page.locator("#app .pp-tabs")).toBeVisible()
  return page.locator("#app")
}
const tab = (page: Page, id: string) => page.locator(`#app .pp-tab[data-tab="${id}"]`)

test("@phone the Why tab shows his reasons and his own decision", async ({ page }) => {
  const app = await openPrep(page, { why: { nicotine: ["money"] }, whyOwn: "I want my mornings back", wt: { dec: "Not one, from my quit day." } })
  await tab(page, "why").click()
  await expect(app.locator(".pp-chip", { hasText: "To save money" })).toBeVisible()
  await expect(app.locator(".pp-chip", { hasText: "I want my mornings back" })).toBeVisible()
  await expect(app.locator(".pp-dec")).toHaveText("Not one, from my quit day.")
})

test("@phone with no reasons picked, the Why tab offers to pick them", async ({ page }) => {
  const app = await openPrep(page)
  await tab(page, "why").click()
  await expect(app.getByRole("button", { name: "Pick your reasons" })).toBeVisible()
})

test("@phone the Your head tab shows the belief he rated highest, with its answer", async ({ page }) => {
  const app = await openPrep(page, { rate: { relax: 5, focus: 2 } })
  await tab(page, "head").click()
  const list = app.locator(".pp-bel")
  await expect(list).toContainText("helps me relax")
  await expect(list).not.toContainText("focus")
})

test("@phone a way picked on The gap is kept after a reload", async ({ page }) => {
  const app = await openPrep(page, { rate: { relax: 5 } })
  await tab(page, "gap").click()
  const way = app.locator(".pp-gap .chip").first()
  const words = await way.textContent()
  await way.click()
  await page.reload()
  await tab(page, "gap").click()
  await expect(app.locator(".pp-gap .chip", { hasText: words! })).toHaveAttribute("aria-pressed", "true")
})

test("@phone a ticked job is kept after a reload", async ({ page }) => {
  const app = await openPrep(page)
  await tab(page, "clear").click()
  const box = app.locator(".pp-jobs li > button").first()
  await box.click()
  await page.reload()
  await tab(page, "clear").click()
  await expect(app.locator(".pp-jobs li > button").first()).toHaveAttribute("aria-pressed", "true")
})

test("@phone a quit date tomorrow puts every tab before day 1 on today, and drops Until then", async ({ page }) => {
  await openPrep(page, {}, 1)
  await expect(tab(page, "wait")).toHaveCount(0)
  for (const id of ["why", "head", "set", "gap"]) await expect(tab(page, id)).toContainText("Today")
})

test("@phone a drinker sees the see-a-doctor warning on the first tab", async ({ page }) => {
  const app = await openPrep(page, { add: "alcohol", prods: ["drink"] })
  await tab(page, "wait").click()
  await expect(app.locator(".pp-box")).toContainText("See a doctor before day 1")
})

test("@phone every tab fits one phone screen, for every addiction", async ({ page }) => {
  test.setTimeout(240_000)
  const full = { why: { nicotine: ["health", "money", "control"] }, whyOwn: "I'm tired of needing it every hour", rate: { relax: 5, cope: 4, focus: 4 }, wt: { dec: "I am done with it. From my quit day, not one.", name: "Sam" } }
  const tooTall: string[] = []
  for (const add of ["nicotine", "alcohol", "weed", "porn", "gambling", "gaming", "phone", "other"]) {
    await openPrep(page, { ...full, add, prods: add === "nicotine" ? ["cigarettes", "vape"] : [] })
    for (const ph of [{ w: 320, h: 568 }, { w: 360, h: 640 }]) {
      await page.setViewportSize({ width: ph.w, height: ph.h })
      for (const id of ["wait", "why", "head", "set", "gap", "clear", "day1"]) {
        await tab(page, id).click()
        await expect(page.locator("#app .foot")).toBeVisible()
        const over = await page.evaluate(() => Math.ceil(document.querySelector("#app .foot")!.getBoundingClientRect().bottom + window.scrollY - window.innerHeight))
        if (over > 0) tooTall.push(`${add} ${ph.w}x${ph.h} ${id}: ${over}px too tall`)
      }
    }
  }
  expect(tooTall, "tabs that need scrolling on a phone").toEqual([])
})
