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
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

const LESSONS: { day: number; title: string; body: string; by?: Record<string, { t: string }> }[] = JSON.parse(
  readFileSync(join(process.cwd(), "src/quit/page/data/live.json"), "utf8"),
).lessons

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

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
  await expect(app.locator("h2")).toHaveText("The fog")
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
  await expect(app).toContainText("For a long time gaming was the exit when life got hard.")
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
  const extra = { ...extraLong, why: { alcohol: ["health", "money", "control", "family"] } }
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

// Days 15 to 90: since 25 Dec a lesson for every day (his ask: "every day until day 90 needs a lesson"), with milestones
// on days 21, 30, 60 and 90. Past day 90, day 90's lesson stays.
test("every day from 3 days before day 1 to day 90 has its own lesson", () => {
  const days = new Set(LESSONS.map((l) => l.day))
  const missing = []
  for (let d = -3; d <= 90; d++) if (d !== 0 && !days.has(d)) missing.push(d)
  expect(missing).toEqual([])
})

test("@phone a day with its own later lesson shows that lesson", async ({ page }) => {
  const app = await openLesson(page, "nicotine", 30)
  await expect(app.locator("h2")).toHaveText("One month")
  await expect(app.locator(".kick").first()).toHaveText("Today's lesson · Day 30")
})

test("@phone a day that once had no lesson now shows its own", async ({ page }) => {
  const app = await openLesson(page, "nicotine", 22)
  await expect(app.locator(".kick").first()).toHaveText("Today's lesson · Day 22")
  await expect(app.locator("h2")).toHaveText(LESSONS.find((l) => l.day === 22)!.title)
})

test("@phone after the last lesson, day 90's lesson stays", async ({ page }) => {
  const app = await openLesson(page, "weed", 120)
  await expect(app.locator("h2")).toHaveText("Ninety days")
  await expect(app.locator(".kick").first()).toHaveText("Day 120 · the lessons end at day 90")
})

// His notes of 25 Dec: day -3 "We should have all the reasons here"; day -1 "should be connected to ... the wording they
// use along the quit tool. There's a place where they pick a wording for when cravings arise".
test("@phone 3 days before day 1, the lesson shows every reason the user picked", async ({ page }) => {
  const why = { nicotine: ["health", "money", "control", "family"] }
  const app = await openLesson(page, "nicotine", -3, { why, whyOwn: "I want my mornings back", when: "own", dateOwn: daysAgo(-3), start: undefined })
  const box = app.locator(".xt")
  for (const t of ["I want my mornings back", "To save money", "For my family or friends"]) await expect(box).toContainText(t)
})

test("@phone the night before day 1, the lesson shows the line the user picked for a craving", async ({ page }) => {
  const app = await openLesson(page, "nicotine", -1, { wt: { says: ["0"] }, when: "own", dateOwn: daysAgo(-1), start: undefined })
  await expect(app.locator(".xt")).toContainText("I have already quit.")
})

// Every later lesson fits the smallest phone; three groups of days so the runs go side by side.
const extraLong = { whyOwn: "I want my mornings back and my lungs clear again", wt: { dec: "I am done letting this run my evenings.", says: ["0"], act: ["Drink a glass of water"], name: "my brother", slip: ["tell"] } }
for (const [from, to] of [[15, 39], [40, 64], [65, 90]]) {
  test(`@phone every lesson from day ${from} to day ${to} fits the smallest phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    for (let day = from; day <= to; day++) {
      // Each day with the addiction whose fact is longest, so the tallest screen of that day is the one checked.
      const by = LESSONS.find((l) => l.day === day)?.by ?? {}
      const add = Object.entries(by).sort((a, b) => b[1].t.length - a[1].t.length)[0]?.[0] ?? "nicotine"
      await openLesson(page, add, day, extraLong)
      await expect(page.locator("#app .scr.lsn")).toBeVisible()
      // The fit steps (99-fit.js) run again once the fonts have loaded, so wait for the screen to settle.
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight), { message: `${add} day ${day}` })
        .toBeLessThanOrEqual(2)
    }
  })
}

// His ask, 25 Dec: "Make sure there are no nicotine if i had picked weed earlier".
const NICOTINE = /nicotine|smok|cigar|tobacco|vap(e|ing)|pouch|snus/i

test("the words every addiction shares never mention nicotine", () => {
  expect(LESSONS.filter((l) => NICOTINE.test(l.title + " " + l.body)).map((l) => l.day)).toEqual([])
})

test("a fact shown for another addiction is never about nicotine", () => {
  const wrong = LESSONS.flatMap((l) => Object.entries(l.by ?? {}).filter(([add, f]) => add !== "nicotine" && NICOTINE.test(f.t)).map(([add]) => `${add} day ${l.day}`))
  expect(wrong).toEqual([])
})

test("@phone after changing from nicotine to weed, a nicotine swap is gone from the lesson", async ({ page }) => {
  const app = await openLesson(page, "weed", 5, { swaps: ["n-normal:0"], swapMore: "Call my brother" })
  await expect(app.locator(".xt")).toContainText("Call my brother")
  await expect(app).not.toContainText(NICOTINE)
})

test("@phone after changing from nicotine to weed, a nicotine starting line is gone from the decision", async ({ page }) => {
  const app = await openLesson(page, "weed", 14, { wt: { dec: "From day 1, I don’t use nicotine." }, whyOwn: "I want my mornings back" })
  await expect(app.locator(".xt")).toContainText("I want my mornings back")
  await expect(app).not.toContainText(NICOTINE)
})
