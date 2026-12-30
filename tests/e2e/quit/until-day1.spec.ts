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
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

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
  await expect(app.getByRole("button", { name: "To save money" })).toBeVisible()
  await expect(app.getByRole("button", { name: "I want my mornings back" })).toBeVisible()
  await expect(app.getByLabel("Your decision, in your own words")).toHaveValue("Not one, from my quit day.")
})

// His note, 26 Dec: the two ticks on this tab "go nowhere, and dont tell them to write it out on paper, because we will
// help them do it through the website".
test("@phone the reason he taps as hitting hardest is kept, and leads Craving now?", async ({ page }) => {
  const app = await openPrep(page, { why: { nicotine: ["health", "money"] }, whyOwn: "I want my mornings back" })
  await tab(page, "why").click()
  await app.getByRole("button", { name: "To save money" }).click()
  await page.reload()
  await tab(page, "why").click()
  await expect(app.getByRole("button", { name: "To save money" })).toHaveAttribute("aria-pressed", "true")
  await tab(page, "day1").click()
  await expect(app.locator(".pp-box")).toContainText("To save money")
  await app.getByRole("button", { name: "Craving now?" }).click()
  await expect(app.getByRole("button", { name: /Remember why/ })).toContainText("To save money")
})

test("@phone the decision he writes on the Why tab is waiting on the Day 1 tab after a reload", async ({ page }) => {
  const app = await openPrep(page)
  await tab(page, "why").click()
  await app.getByLabel("Your decision, in your own words").fill("I am done. Not one more.")
  await page.reload()
  await tab(page, "day1").click()
  await expect(app.locator(".pp-dec")).toHaveText("I am done. Not one more.")
})

test("@phone the Why tab fits one phone screen with seven reasons and a long decision", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const why = { gaming: ["control", "prod", "family", "nojoy", "time", "real", "future"] }
  const app = await openPrep(page, { add: "gaming", prods: [], why, whyTop: { gaming: "control" }, wt: { dec: "I've decided. I'm done with gaming, for good, from my quit day." } })
  await tab(page, "why").click()
  await expect(app.locator(".pp-box .pp-pick")).toHaveCount(7)
  const over = await page.evaluate(() => Math.ceil(document.querySelector("#app .foot")!.getBoundingClientRect().bottom + window.scrollY - window.innerHeight))
  expect(over).toBeLessThanOrEqual(0)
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

// His pick, 21 Dec (proposal 1): the 80% exercise is a step of its own ("Your swaps", tests/e2e/quit/swaps.spec.ts); the gap
// tab of Until day 1 only reminds him of what he picked there.
test("@phone The gap tab shows the swaps he picked, and leads back to Your swaps", async ({ page }) => {
  const app = await openPrep(page, { rate: { relax: 5 }, swaps: ["relax:0"], wt: { act: ["Go for a short walk"], actOwn: "" } })
  await tab(page, "gap").click()
  await expect(app.locator(".pp-box .pp-chip")).toHaveCount(1)
  await expect(app.locator(".pp-box .pp-if")).toContainText("go for a short walk")
  await app.getByRole("button", { name: "Change your swaps" }).click()
  await expect(app.getByRole("heading", { name: "What gives you most of it?" })).toBeVisible()
})

test("@phone with no swaps picked, The gap tab sends him to Your swaps", async ({ page }) => {
  const app = await openPrep(page, { rate: { relax: 5 } })
  await tab(page, "gap").click()
  await app.getByRole("button", { name: "Open Your swaps" }).click()
  await expect(app.getByRole("heading", { name: "What gives you most of it?" })).toBeVisible()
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

// His note, 21 Dec: the line "stopping completely beats cutting down ... Most smokers" is smoker-only; "generalize it".
// His note, 22 Dec: a finding that does not point one way does not belong here. Only nicotine and alcohol have one
// (research: Lindson 2019 + Lindson-Hawley 2016; Dawson 2007). Weed and porn studies did not compare the two ways.
test("@phone Until then shows a finding that points one way, with its source, for nicotine and alcohol", async ({ page }) => {
  const cases = [
    ["nicotine", ["cigarettes"], /stopping all at once won/, /Lindson 2019/],
    ["alcohol", ["drink"], /7 in 100 who stayed off drink/, /Dawson 2007/],
  ] as const
  for (const [add, prods, finding, source] of cases) {
    const app = await openPrep(page, { add, prods: [...prods] })
    await tab(page, "wait").click()
    await expect(app.locator(".pp-box .xf").last(), add).toContainText(finding)
    await expect(app.locator(".pp-box .xf").last(), add).toContainText(source)
  }
})

test("@phone Until then makes no claim for an addiction with no clear finding", async ({ page }) => {
  for (const add of ["gaming", "weed", "porn"]) {
    const app = await openPrep(page, { add, prods: [] })
    await tab(page, "wait").click()
    await expect(app.locator(".pp-box .xf"), add).toHaveCount(0)
  }
})

test("@phone Until then does not tell the user not to cut down", async ({ page }) => {
  const app = await openPrep(page)
  await tab(page, "wait").click()
  await expect(app.locator(".pp-box")).not.toContainText(/no cutting down|no deals|don't quit/i)
})

test("@phone no Until day 1 tab offers gum, lozenges or patches", async ({ page }) => {
  const app = await openPrep(page, { add: "nicotine", prods: ["cigarettes"] })
  for (const id of ["wait", "why", "head", "set", "gap", "clear", "day1"]) {
    await tab(page, id).click()
    await expect(app.locator(".pp-box"), id).not.toContainText(/\bgum\b|lozenge|patch/i)
  }
})

/** Open "Start day 1" as a user whose day 1 is `days` away. */
async function openStart(page: Page, days: number, extra: Record<string, unknown> = {}) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.goto("/quit")
  const answers = { add: "nicotine", prods: ["vape"], amtDone: true, rv: 2, goal: "stop", when: "own", dateOwn: inDays(days), at: "day1", tool: "day1", ...extra }
  await page.evaluate((a) => localStorage.setItem("qf4", JSON.stringify(a)), answers)
  await page.reload()
  return page.locator("#app")
}

// His note, 21 Dec (Start day 1): "I input 30 december as a quit date, but then now i am told to start today in order to
// move on, which feels bad".
test("@phone with day 1 ahead, Start day 1 shows the countdown and lets the user go on without starting early", async ({ page }) => {
  const app = await openStart(page, 9)
  await expect(app.getByRole("heading", { name: "Start day 1" })).toBeVisible()
  await expect(app.locator(".d1-count")).toHaveText("Day 1 is in 9 days. It starts by itself that morning.")
  await expect(app.getByTestId("next")).toBeEnabled()
  await app.getByTestId("next").click()
  await expect(page.locator("#app .mrow").first()).toBeAttached()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("qf4")!))
  expect(saved.start, "nothing started early").toBe("")
  expect(saved.seen.day1, "the gate is not walked through before day 1").toBeUndefined()
})

test("@phone with day 1 ahead, Start day 1 shows what to do today and opens the list for each day", async ({ page }) => {
  const app = await openStart(page, 9)
  await expect(app.locator(".d1-today")).toContainText("Until then: just notice")
  await app.getByTestId("open-prep").click()
  await expect(app.getByRole("heading", { name: "Until day 1" })).toBeVisible()
})

test("@phone starting earlier is still possible, but only as a quiet extra", async ({ page }) => {
  const app = await openStart(page, 9)
  await expect(app.locator(".hot")).toHaveCount(0)
  await app.getByRole("button", { name: "Start today instead" }).click()
  await expect(app.getByRole("heading", { name: "You're on day 1" })).toBeVisible()
})

// His pick, 21 Dec (proposal 1): Start day 1 is a gate on his date that "opens by itself that day".
test("@phone on the day itself day 1 has started by itself", async ({ page }) => {
  const app = await openStart(page, 0)
  await expect(app.getByRole("heading", { name: "You're on day 1" })).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("qf4")!))
  expect(saved.start).toBe(inDays(0))
})

test("@phone a day 1 cleared on its own date stays cleared, and waits for the tap", async ({ page }) => {
  const app = await openStart(page, 0)
  await app.getByRole("button", { name: "Wrong day? Clear it" }).click()
  await page.reload()
  await expect(app.getByRole("heading", { name: "Start day 1" })).toBeVisible()
  await expect(app.getByTestId("next")).toBeDisabled()
  await app.getByRole("button", { name: "I'm starting today" }).click()
  await expect(app.getByRole("heading", { name: "You're on day 1" })).toBeVisible()
})

test("@phone Start day 1 fits one phone screen with day 1 ahead, on small phones", async ({ page }) => {
  const tooTall: string[] = []
  for (const ph of [{ w: 320, h: 568 }, { w: 360, h: 640 }]) {
    await page.setViewportSize({ width: ph.w, height: ph.h })
    await openStart(page, 9)
    await expect(page.locator("#app .foot")).toBeVisible()
    const over = await page.evaluate(() => Math.ceil(document.querySelector("#app .foot")!.getBoundingClientRect().bottom + window.scrollY - window.innerHeight))
    if (over > 0) tooTall.push(`${ph.w}x${ph.h}: ${over}px too tall`)
  }
  expect(tooTall).toEqual([])
})
