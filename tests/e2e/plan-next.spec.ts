import { test, expect } from "./fixtures/test"
import type { Page } from "@playwright/test"
import { ROUTES } from "@/src/shared/routes"
import { getTodayInTimezone } from "@/src/shared/dateUtils"
import { addDays } from "@/src/goals/oneThingService"
import { planWithSteps, seedLifePlan } from "./helpers/lifePlan"
import { fingerprint, seedAndCopy } from "./helpers/planNewCopy"

/**
 * THE SEASON IS DONE: THE NEXT PLAN (Plans/plan-rounds.md), through the real pages.
 * The button on Today, the draft that survives a reload, the start, and the old plan under Earlier plans.
 */
const OLD = "Walk every morning"
const planEndedYesterday = (today: string) => ({
  ...planWithSteps([{ id: "s1", title: "Stretch", daysPerWeek: 7 }]),
  northStar: "A calm house by the water",
  season: { id: "season1", startedOn: addDays(today, -90), endsOn: addDays(today, -1), sentence: OLD },
})
const saved = (page: Page) => expect(page.getByTestId("draft-status")).toHaveAttribute("data-state", "saved")
/** A save waits a few seconds after typing, and longer after a failed one. */
const SAVE = { timeout: 45_000 }
const next = (page: Page) => page.getByTestId("next-go").click()

test.describe("The next plan", () => {
  test("goes from Today to a started plan, and keeps the old one to read", async ({ page, account, accountTimezone }) => {
    await seedLifePlan(page, account.id, planEndedYesterday(getTodayInTimezone(accountTimezone)))
    await page.goto(ROUTES.plan)
    await page.getByTestId("due-season-ended").getByRole("button", { name: /Start your next plan/ }).click()

    await page.getByTestId("outcome-did").click()
    await page.getByTestId("look-back").fill("Mornings were easy")
    await next(page)
    await next(page) // only the season
    await page.getByTestId("next-sentence").fill("Swim twice a week")
    await saved(page)

    await page.reload()
    await expect(page.getByTestId("next-sentence")).toHaveValue("Swim twice a week")
    await next(page)
    await page.getByTestId("next-why").fill("My back")
    await next(page)
    await next(page)
    await page.getByTestId("start-plan").click()
    await page.waitForURL(/\/plan\?step=today/)

    await page.goto(ROUTES.planEarlier)
    await page.getByTestId("earlier-plan").click()
    const old = page.getByTestId("earlier-plan-read")
    await expect(old).toContainText(OLD)
    await expect(old).toContainText("Mornings were easy")
    await expect(old).toContainText("A calm house by the water")
    const plan = (await (await page.request.get("/api/life-plan")).json()) as { plan: { seasons: Array<{ sentence: string; ended_on: string | null }> } }
    expect(plan.plan.seasons.find((s) => s.ended_on === null)?.sentence).toBe("Swim twice a week")
  })

  test("the old words stay in sight while they are changed", async ({ page, account, accountTimezone }) => {
    await seedLifePlan(page, account.id, planEndedYesterday(getTodayInTimezone(accountTimezone)))
    await page.goto(ROUTES.planNext)
    await page.getByTestId("outcome-did").click()
    await next(page)
    await page.getByTestId("scope-whole").click()
    await next(page)
    await page.getByTestId("change-star").click()
    await page.getByTestId("answer-star").fill("A cabin in the hills")
    await expect(page.getByTestId("old-star")).toContainText("A calm house by the water")

    const [old] = await Promise.all([page.waitForEvent("popup"), page.getByTestId("old-plan-link").click()])
    await expect(old.getByTestId("plan-now")).toContainText("A calm house by the water")
  })

  test("deleting an old plan asks twice", async ({ page, account, accountTimezone }) => {
    await seedLifePlan(page, account.id, planEndedYesterday(getTodayInTimezone(accountTimezone)))
    await page.request.post("/api/life-plan/rounds", { data: { changeId: crypto.randomUUID() } })
    await page.goto(ROUTES.planEarlier)
    const cards = page.getByTestId("earlier-plan")
    await expect(cards.first()).toBeVisible()
    const before = await cards.count()
    await cards.first().click()
    await page.getByTestId("delete-plan").click()
    await page.getByTestId("delete-yes").click()
    await expect(page.getByRole("button", { name: "Yes, delete for good" })).toBeVisible()
    await page.getByTestId("delete-yes").click()
    await page.waitForURL((u) => u.pathname === ROUTES.planEarlier && !u.search)
    await expect(cards).toHaveCount(before - 1)
  })
})

test("On the copy space: the next plan starts there, and no row of the real plan moves", async ({ page, account }) => {
  await seedAndCopy(page, account.id)
  const real = await fingerprint(account.id)
  await page.goto(ROUTES.planNewNext)
  await page.getByTestId("outcome-did").click()
  await next(page)
  await next(page) // only the season
  while (await page.getByTestId("step-goals").isVisible()) await next(page)
  await page.getByTestId("next-sentence").fill("Tried on the copy")
  await next(page)
  await next(page)
  await next(page)
  await page.getByTestId("start-plan").click()
  await page.waitForURL((u) => u.pathname === ROUTES.planNew)
  await page.goto(ROUTES.planNewEarlier)
  await expect(page.getByTestId("earlier-plan")).toHaveCount(1)
  expect(await fingerprint(account.id)).toEqual(real)
})

test.describe("What was typed is still there", () => {
  const box = (page: Page) => page.getByLabel(/north star/i).and(page.locator("textarea")).first()

  test("after the saves failed and the page was closed", async ({ page, account }) => {
    await seedLifePlan(page, account.id, { ...planWithSteps([]), northStar: "Before" })
    await page.goto(`${ROUTES.plan}?step=star`)
    await expect(box(page)).toHaveValue("Before")
    await page.route("**/api/life-plan", (route) => (route.request().method() === "PATCH" ? route.abort() : route.continue()))
    await box(page).fill("Typed with no signal")
    await page.waitForFunction(() => Object.keys(localStorage).some((k) => k.startsWith("plan-unsent:")))
    await page.goto("about:blank")
    await page.unroute("**/api/life-plan")

    await page.goto(`${ROUTES.plan}?step=star`)
    await expect(box(page)).toHaveValue("Typed with no signal")
    await expect
      .poll(async () => ((await (await page.request.get("/api/life-plan")).json()) as { plan: { north_stars: Array<{ text: string }> } }).plan.north_stars.map((n) => n.text), SAVE)
      .toContain("Typed with no signal")
  })

  const starOnAccount = async (page: Page) =>
    ((await (await page.request.get("/api/life-plan")).json()) as { plan: { north_stars: Array<{ text: string }> } }).plan.north_stars.map((n) => n.text)

  test("after a save landed and its reply was lost, with no false question", async ({ page, account }) => {
    await seedLifePlan(page, account.id, { ...planWithSteps([]), northStar: "Before" })
    await page.goto(`${ROUTES.plan}?step=star`)
    await expect(box(page)).toHaveValue("Before")
    let lost = 0
    await page.route("**/api/life-plan", async (route) => {
      if (route.request().method() !== "PATCH" || lost > 0) return route.continue()
      await route.fetch()
      lost += 1
      await route.abort()
    })
    await box(page).fill("First words")
    await expect.poll(() => lost, SAVE).toBe(1)
    await box(page).fill("First words and more")
    await expect.poll(() => starOnAccount(page), SAVE).toContain("First words and more")
    await expect(box(page)).toHaveValue("First words and more")
    await expect(page.getByTestId("both-changed")).toHaveCount(0)
  })

  test("a journal line, when the next visit saved the plan but could not read the days", async ({ page, account, accountTimezone }) => {
    const today = getTodayInTimezone(accountTimezone)
    await seedLifePlan(page, account.id, { ...planWithSteps([]), northStar: "Before" })
    await page.goto(`${ROUTES.plan}?step=star`)
    await expect(box(page)).toHaveValue("Before")
    // What a page that closed with no signal leaves behind: its own note, with a day in it the account never got.
    await page.evaluate(([user, day]) => {
      const plan = JSON.parse(localStorage.getItem(`north-star-v1:${user}`)!) as { notes: Record<string, string> }
      const empty = { daily: {}, logged: {}, notes: {}, journal: {}, numbers: {} }
      localStorage.setItem(`plan-unsent:${user}:gone`, JSON.stringify({ planId: null, at: 1, base: JSON.stringify(plan), baseDays: empty, plan: JSON.stringify({ ...plan, notes: { [day!]: "Written on the train" } }) }))
    }, [account.id, today])
    await page.route("**/api/life-plan/day", (route) => (route.request().method() === "GET" ? route.abort() : route.continue()))
    await page.reload()
    await expect(box(page)).toHaveValue("Before")
    await box(page).fill("After")
    await expect.poll(() => starOnAccount(page), SAVE).toContain("After")
    await page.unroute("**/api/life-plan/day")
    await page.reload()
    await expect
      .poll(async () => ((await (await page.request.get("/api/life-plan/day")).json()) as { notes: Record<string, string> }).notes[today], SAVE)
      .toBe("Written on the train")
  })

  test("after starting over: the old plan is under Earlier plans", async ({ page, account }) => {
    await seedLifePlan(page, account.id, { ...planWithSteps([]), northStar: "Do not lose this" })
    await page.goto(`${ROUTES.plan}?step=star`)
    await expect(box(page)).toHaveValue("Do not lose this")
    await page.getByRole("button", { name: "start over" }).click()
    await page.getByRole("button", { name: /the whole plan/ }).click()
    await expect(page.getByText("Do not lose this")).toHaveCount(0)
    await page.goto(ROUTES.planEarlier)
    await page.getByTestId("earlier-plan").first().click()
    await expect(page.getByTestId("earlier-plan-read")).toContainText("Do not lose this")
  })
})
