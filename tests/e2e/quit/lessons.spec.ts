/**
 * "TODAY'S LESSON" ON /quit (source: src/quit/page/js/20-screens.js SCR.lesson, words in src/quit/page/data/live.json).
 *
 * Round 2 (his notes, 21 Dec, on the "Lessons and quotes" page): "I would always prefer these to be more inspirational,
 * over prescriptive". So: no "Do this" box; one text for every addiction; a fact only where a checked study fits that
 * addiction; the user's own words on some days; his picked quote last. Every lesson fits one small phone screen.
 *
 * The page keeps its answers under the storage key "qf4"; `start` is day 1.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** Open Today's lesson as a user on day `day` of quitting `add`, with the answers in `extra`. */
async function openLesson(page: Page, add: string, day: number, extra: Record<string, unknown> = {}) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.goto("/quit")
  const answers = { add, prods: [], amtDone: true, rv: 2, goal: "stop", start: daysAgo(day - 1), at: "lesson", tool: "lesson", ...extra }
  await page.evaluate((a) => localStorage.setItem("qf4", JSON.stringify(a)), answers)
  await page.reload()
  await expect(page.locator("#app h2")).toBeVisible()
  return page.locator("#app")
}

test("@phone a lesson has no 'Do this' box", async ({ page }) => {
  const app = await openLesson(page, "nicotine", 3)
  await expect(app.locator("h2")).toHaveText("Day 3: the fog")
  await expect(app).not.toContainText("Do this")
})

test("@phone a lesson ends with the quote he picked for that day", async ({ page }) => {
  const app = await openLesson(page, "nicotine", 14)
  await expect(app.locator(".lq")).toContainText("the end of the beginning")
})

test("@phone a fact measured in this addiction shows under the lesson", async ({ page }) => {
  const app = await openLesson(page, "porn", 7)
  await expect(app.locator(".lf")).toContainText("better mood")
})

test("@phone with no study for this addiction, the lesson shows no fact", async ({ page }) => {
  const app = await openLesson(page, "gaming", 7)
  await expect(app.locator("h2")).toHaveText("One week")
  await expect(app.locator(".lf")).toHaveCount(0)
})

test("@phone the lesson uses the user's own addiction word", async ({ page }) => {
  const app = await openLesson(page, "gaming", 13)
  await expect(app).toContainText("For a long time, gaming was the exit.")
})

test("@phone day 7 shows the user's own reasons", async ({ page }) => {
  const app = await openLesson(page, "alcohol", 7, { whyOwn: "I want my mornings back" })
  await expect(app.locator(".xt")).toContainText("I want my mornings back")
})

test("@phone the longest lesson fits one small phone screen", async ({ page }) => {
  await openLesson(page, "weed", 14, { wt: { dec: "I am done letting this run my evenings." } })
  const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  expect(over).toBeLessThanOrEqual(2)
})

test("@phone every lesson, from 3 days before day 1 to day 14, fits the smallest phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const extra = { whyOwn: "I want my mornings back and my lungs clear again", wt: { dec: "I am done letting this run my evenings." } }
  for (let day = -3; day <= 14; day++) {
    if (day === 0) continue
    // Before day 1 the lesson follows the chosen date; from day 1 on, the start day.
    const when = day < 0 ? { when: "own", dateOwn: daysAgo(day), start: undefined } : {}
    await openLesson(page, "alcohol", day, { ...extra, ...when })
    await expect(page.locator("#app .scr.lsn")).toBeVisible()
    const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    expect(over, `day ${day}`).toBeLessThanOrEqual(2)
  }
})
