/**
 * YOUR STORY (the past-attempts part of "Tools for quitting"), walked as a visitor on a phone.
 *
 * His notes of 20 Dec: the part opens at its start with nothing made up; how long a try lasted is five buttons and a
 * plain number box (no slider, no plus or minus); "I was ..., and I told myself ..., Then ..." (22 Dec) with his own words
 * at the top of each list; every screen fits a phone with no text cut off; each kind of user keeps his own story.
 * What the part keeps, and its shape: src/quit/story/core.ts. The screens are built into `public/quit-tool.html`.
 */
import type { Page } from "@playwright/test"
import type { Stories } from "@/src/quit/story/core"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

const openScreen = (page: Page, key: string) =>
  page.evaluate((k) => document.querySelector<HTMLButtonElement>(`.map button[data-k="${k}"]`)?.click(), key)

/** The part, as a visitor who picked `add`: on its first screen, nothing answered. */
async function openStory(page: Page, add: string, product?: string) {
  await page.addInitScript(() => {
    // the page ignores a tap in the first moment a screen shows; the offer to save shows once per tab
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
    sessionStorage.setItem("quit-offer", "1")
  })
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: add }).first().click()
  if (product) await app.locator(".tile", { hasText: product }).first().click()
  await openScreen(page, "tried")
  await expect(app.getByRole("heading", { name: "Have you tried to stop before?" })).toBeVisible()
  return app
}

const next = (page: Page) => page.getByTestId("next").click()
const back = (page: Page) => page.getByTestId("back").last().click()

/** What the part has kept: the text of `qfstory`, as the page reads it. */
const kept = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("qfstory")
    return raw ? (JSON.parse(raw) as { v: number; stories: Stories }) : null
  })

/** Answers "tried 2-5 times" and goes on to a new try's first screen. */
async function toFirstTry(page: Page) {
  const app = page.locator("#app")
  await app.getByRole("button", { name: "Tried 2-5 times" }).click()
  await next(page)
  await next(page) // ages: skipped
  await app.getByRole("button", { name: "+ Add a try" }).click()
  await expect(app.getByRole("heading", { name: "When was it, and how long did it last?" })).toBeVisible()
  await app.getByLabel("How old were you?").fill("19")
  return app
}

test("@phone the part opens at its start with nothing made up", async ({ page }) => {
  const app = await openStory(page, "Weed")
  await expect(app.getByRole("button", { name: /^Tried / })).toHaveCount(4)
  await expect(app.locator('.t11 button[aria-pressed="true"]')).toHaveCount(0)
  expect(await kept(page)).toBeNull()
})

test("@phone the picture draws only what he entered: plain hills before the ages, then his ages on them", async ({ page }) => {
  const app = await openStory(page, "Weed")
  await app.getByRole("button", { name: "Tried 2-5 times" }).click()
  await next(page)
  const picture = app.locator(".sp-box")
  await expect(picture).toContainText("Your answers draw your story here")
  await expect(picture).not.toContainText("Started")
  await app.getByLabel("When you started").fill("15")
  await app.getByLabel("Your age now").fill("29")
  await expect(picture).toContainText("Started 15")
  await expect(picture).toContainText("Today 29")
})

test("@phone how long a try lasted is five buttons and a plain number box, with no slider and no plus or minus", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  for (const name of ["1 day", "1 week", "1 month", "3 months", "1 year"]) await expect(app.getByRole("button", { name })).toBeVisible()
  await expect(app.locator('input[type="range"]')).toHaveCount(0)
  await expect(app.getByRole("button", { name: /^(\+|−|-)$|more|less/i })).toHaveCount(0)
  await expect(app.getByLabel("Or type the number of days")).toBeVisible()
})

test("@phone a button for how long fills the days box, and typing days picks the length", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  const days = app.getByLabel("Or type the number of days")
  await app.getByRole("button", { name: "3 months" }).click()
  await expect(days).toHaveValue("90")
  await expect(app.getByRole("button", { name: "3 months" })).toHaveAttribute("aria-pressed", "true")
  await days.fill("45")
  await expect(app.getByRole("button", { name: "3 months" })).toHaveAttribute("aria-pressed", "false")
  await expect(app.getByText("That is 45 days.")).toBeVisible()
  await days.fill("7")
  await expect(app.getByRole("button", { name: "1 week" })).toHaveAttribute("aria-pressed", "true")
})

test("@phone the days box is as wide as the page, and Next waits for a length", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  const box = await app.getByLabel("Or type the number of days").boundingBox()
  const presets = await app.getByRole("button", { name: "1 week" }).boundingBox()
  const row = await app.locator(".st-presets").boundingBox()
  expect(box!.width).toBeGreaterThanOrEqual(row!.width - 2)
  expect(presets!.width).toBeLessThan(box!.width / 3)
  await expect(page.getByTestId("next")).toBeDisabled()
  await app.getByRole("button", { name: "1 day" }).click()
  await expect(page.getByTestId("next")).toBeEnabled()
})

test("@phone days that make no sense are refused in words, and Next stays off", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  const days = app.getByLabel("Or type the number of days")
  for (const bad of ["0", "1.5", "abc", "99999"]) {
    await days.fill(bad)
    await expect(app.getByText(/Type a whole number of days, from 1 to 18,250/)).toBeVisible()
    await expect(page.getByTestId("next")).toBeDisabled()
  }
  await days.fill("12")
  await expect(app.getByText(/Type a whole number of days/)).toBeHidden()
  await expect(page.getByTestId("next")).toBeEnabled()
})

test("@phone what pulled you back is a sentence, and each gap's list starts with a box for his own words", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await next(page)
  await expect(app.getByRole("heading", { name: "What pulled you back?" })).toBeVisible()
  for (const lead of ["I was", "and I told myself", "Then"]) await expect(app.getByText(lead, { exact: true })).toBeVisible()
  await app.getByRole("button", { name: /^I was:/ }).click()
  const own = app.getByLabel(/Where were you, what was going on\? Type your own/)
  const firstTap = app.locator(".chip").first()
  expect((await own.boundingBox())!.y).toBeLessThan((await firstTap.boundingBox())!.y)
  await own.fill("at my sister's wedding")
  await app.getByRole("button", { name: "home alone" }).click()
  await app.getByRole("button", { name: "Close I was" }).click()
  await expect(app.getByRole("button", { name: /^I was:/ })).toHaveText("at my sister's wedding, home alone")
})

test("@phone a gap's list opens on the same screen, and opening the next gap closes it", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await next(page)
  await app.getByRole("button", { name: /^I was:/ }).click()
  await expect(app.getByRole("heading", { name: "What pulled you back?" })).toBeAttached()
  await expect(app.getByRole("button", { name: /^and I told myself:/ })).toBeVisible()
  await expect(app.getByRole("button", { name: "home alone" })).toBeVisible()
  await app.getByRole("button", { name: "home alone" }).click()
  await app.getByRole("button", { name: /^and I told myself:/ }).click()
  await expect(app.getByRole("button", { name: "home alone", exact: true })).toHaveCount(0)
  await expect(app.getByLabel(/What did you tell yourself\? Type your own/)).toBeVisible()
  await expect(app.getByRole("button", { name: /^I was:/ })).toHaveText("home alone")
})

test("@phone what pulled you back shows only the sentence at first, with no own-words box and no lists", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await next(page)
  await expect(app.getByRole("heading", { name: "What pulled you back?" })).toBeVisible()
  await expect(app.getByLabel("In your own words (optional)")).toHaveCount(0)
  await expect(app.getByText("1. Where were you?")).toHaveCount(0)
  await expect(app.locator(".chip")).toHaveCount(0)
})

test("@phone a story keeps what he entered: the shape saved is the typed one", async ({ page }) => {
  await openStory(page, "Weed")
  const app = page.locator("#app")
  await app.getByRole("button", { name: "Tried 2-5 times" }).click()
  await next(page)
  await app.getByLabel("When you started").fill("15")
  await app.getByLabel("When it became a habit").fill("18")
  await app.getByLabel("Your age now").fill("29")
  await next(page)
  await app.getByRole("button", { name: "+ Add a try" }).click()
  await app.getByLabel("How old were you?").fill("19")
  await app.getByRole("button", { name: "1 month" }).click()
  await next(page)
  await app.getByLabel("In your own words").fill("Exam season")
  await app.getByRole("button", { name: "Told someone" }).click()
  await next(page)
  await app.getByRole("button", { name: /^I was:/ }).click()
  await app.getByRole("button", { name: "bored, nothing to do" }).click()
  await next(page)
  expect(await kept(page)).toEqual({
    v: 1,
    stories: {
      weed: {
        v: 1,
        tried: "2-5",
        triedN: null,
        first: 15,
        habit: 18,
        now: 29,
        tries: [
          {
            age: 19,
            days: 30,
            made: "Exam season",
            madeIds: ["told"],
            where: { ids: ["bored"], own: "" },
            feel: { ids: [], own: "" },
            think: { ids: [], own: "" },
            after: { ids: [], own: "" },
          },
        ],
      },
    },
  })
})

test("@phone a reload keeps his tries", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await next(page)
  await next(page)
  await expect(app.getByRole("heading", { name: "Your tries" })).toBeVisible()
  await page.reload()
  await expect(app.getByRole("heading", { name: "Your tries" })).toBeVisible()
  await expect(app.locator(".st-tryopen").getByText("At 19 · 1 week")).toBeVisible()
})

test("@phone each kind of user keeps his own story", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await next(page)
  await next(page)
  // another kind of user: pick alcohol, and look at the part
  await openScreen(page, "pick")
  await app.locator(".tile", { hasText: "Alcohol" }).first().click()
  await openScreen(page, "tried")
  await expect(app.locator('.t11 button[aria-pressed="true"]')).toHaveCount(0)
  await app.getByRole("button", { name: "Tried once" }).click()
  await next(page)
  await next(page)
  await expect(app.getByRole("heading", { name: "Add a try you remember" })).toBeVisible()
  // back to weed: his weed story is as he left it
  await openScreen(page, "pick")
  await app.locator(".tile", { hasText: "Weed" }).first().click()
  await openScreen(page, "tried")
  await expect(app.getByRole("button", { name: "Tried 2-5 times" })).toHaveAttribute("aria-pressed", "true")
  await next(page)
  await next(page)
  await expect(app.locator(".st-tryopen").getByText("At 19 · 1 week")).toBeVisible()
  const stories = (await kept(page))!.stories
  expect(Object.keys(stories).sort()).toEqual(["alcohol", "weed"])
  expect([stories.weed.tried, stories.alcohol.tried]).toEqual(["2-5", "once"])
})

test("@phone Start over wipes the run's answers but leaves his stories", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await next(page)
  await next(page)
  await openScreen(page, "pick")
  const startOver = page.getByRole("button", { name: "Start over" })
  await startOver.click()
  await startOver.click() // the first tap only asks
  const run = await page.evaluate(() => JSON.parse(localStorage.getItem("qf4") || "{}"))
  expect(run.add ?? null).toBeNull()
  expect((await kept(page))!.stories.weed.tries).toHaveLength(1)
  await app.locator(".tile", { hasText: "Weed" }).first().click()
  await openScreen(page, "tried")
  await expect(app.getByRole("button", { name: "Tried 2-5 times" })).toHaveAttribute("aria-pressed", "true")
})

test("@phone the number box under the tiles lights the tile the typed number fits, and keeps the number", async ({ page }) => {
  const app = await openStory(page, "Weed")
  await app.getByLabel("Or type how many times").fill("7")
  await expect(app.getByRole("button", { name: "Tried 5-10 times" })).toHaveAttribute("aria-pressed", "true")
  const weed = (await kept(page))!.stories.weed
  expect([weed.tried, weed.triedN]).toEqual(["5-10", 7])
})

test("@phone a first-timer gets one short screen and no ages or tries", async ({ page }) => {
  const app = await openStory(page, "Weed")
  await app.getByRole("button", { name: "Not tried" }).click()
  await next(page)
  await expect(app.getByRole("heading", { name: "Great job becoming aware that you want to quit." })).toBeVisible()
  await expect(app.getByRole("heading", { name: "When did it start?" })).toHaveCount(0)
})

test("@phone an earlier visit keeps its older answers, and its 'tried' answer comes along into the first story", async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
    sessionStorage.setItem("quit-offer", "1")
  })
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const old = { story: { how: "Started at a party" }, tries: { x: { len: "3 days", why: "", ends: [], helped: [] } }, tried: "5-10" }
  await page.evaluate(
    (o) => localStorage.setItem("qf4", JSON.stringify({ add: "weed", prods: ["joint"], at: "menu", amtDone: true, rv: 2, ...o })),
    old,
  )
  await page.reload()
  await openScreen(page, "tried")
  const app = page.locator("#app")
  await expect(app.getByRole("button", { name: "Tried 5-10 times" })).toHaveAttribute("aria-pressed", "true")
  await next(page)
  await next(page)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("qf4") || "{}"))
  expect(saved.story).toEqual(old.story)
  expect(saved.tries).toEqual(old.tries)
  expect((await kept(page))!.stories.weed.tried).toBe("5-10")
})

test("@phone what his tries teach him shows each try with what helped and what pulled him back", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByLabel("How old were you?").fill("19")
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await app.getByRole("button", { name: "Told someone" }).click()
  await next(page)
  await app.getByRole("button", { name: /^I was:/ }).click()
  await app.getByRole("button", { name: "home alone" }).click()
  await next(page) // Done with this try: the overview
  await next(page) // what they teach you
  await expect(app.getByRole("heading", { name: "What you can learn from your past tries" })).toBeVisible()
  const card = app.getByRole("region", { name: "Try 1 · At 19 · 1 week" })
  await expect(card.locator(".st-ok")).toContainText("Told someone")
  await expect(card.locator(".st-wt")).toContainText("I was home alone.")
})

test("@phone Clear my story empties this kind of user's story and leaves the others", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await next(page)
  await next(page)
  await next(page)
  await app.getByRole("button", { name: "Clear my story" }).click()
  await app.getByRole("button", { name: "Tap again to clear this story" }).click()
  const weed = (await kept(page))!.stories.weed
  expect(weed.tries).toEqual([])
  expect(weed.tried).toBeNull()
})

test("@phone a try left empty is dropped when he goes back", async ({ page }) => {
  await openStory(page, "Weed")
  const app = await toFirstTry(page)
  await app.getByLabel("How old were you?").fill("") // toFirstTry types an age; this try stays empty
  await back(page)
  await expect(app.getByRole("heading", { name: "Add a try you remember" })).toBeVisible()
  expect((await kept(page))!.stories.weed.tries).toEqual([])
})

/* ---------- every screen fits a phone ---------- */

interface Fit {
  footBottom: number
  height: number
  sideways: boolean
  cut: string[]
}

/** Whether the screen on show fits: Back and Next inside the window, no sideways scroll, no word cut off. */
const fit = (page: Page): Promise<Fit> =>
  page.evaluate(() => {
    const foot = document.querySelector("#app .foot")
    const ctx = document.createElement("canvas").getContext("2d")!
    const cut: string[] = []
    document.querySelectorAll<HTMLElement>("#app *").forEach((e) => {
      if (e instanceof SVGElement || e.children.length > 0) return
      if (e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement) {
        const cs = getComputedStyle(e)
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        const room = e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        if (!e.value && e.placeholder && ctx.measureText(e.placeholder).width > room && e instanceof HTMLInputElement) cut.push("placeholder: " + e.placeholder)
        return
      }
      if (e.textContent?.trim() && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) && getComputedStyle(e).display !== "inline") cut.push(e.textContent.trim().slice(0, 40))
    })
    return {
      footBottom: Math.round(foot ? foot.getBoundingClientRect().bottom : 99999),
      height: innerHeight,
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      cut,
    }
  })

async function expectFits(page: Page, what: string) {
  const f = await fit(page)
  expect(f.footBottom, `${what}: Back and Next are inside the window`).toBeLessThanOrEqual(f.height)
  expect(f.sideways, `${what}: no sideways scroll`).toBe(false)
  expect(f.cut, `${what}: no text cut off`).toEqual([])
}

for (const [add, product] of [
  ["Nicotine", "Vape"],
  ["Weed", undefined],
  ["Porn", undefined],
] as const) {
  test(`@phone every screen of Your story fits a 360 x 640 phone (${add})`, async ({ page }) => {
    const app = await openStory(page, add, product)
    await expectFits(page, "tried")
    await app.getByRole("button", { name: "Tried 2-5 times" }).click()
    await next(page)
    await expectFits(page, "ages, empty")
    await app.getByLabel("When you started").fill("15")
    await app.getByLabel("When it became a habit").fill("18")
    await app.getByLabel("Your age now").fill("29")
    await expectFits(page, "ages, filled")
    await next(page)
    await expectFits(page, "overview, no tries")
    await app.getByRole("button", { name: "+ Add a try" }).click()
    await expectFits(page, "when and how long, empty")
    await app.getByLabel("How old were you?").fill("19")
    await app.getByLabel("Or type the number of days").fill("45")
    await expectFits(page, "when and how long, filled")
    await next(page)
    await app.getByLabel("In your own words").fill("Exam season, no time and my parents were around, so I could not")
    await app.getByRole("button", { name: "Somewhere I couldn't (a trip, family)" }).click()
    await expectFits(page, "what made it work")
    await next(page)
    await expectFits(page, "what pulled you back, empty")
    for (const gap of [/^I was:/, /^and I told myself:/, /^Then:/]) {
      await app.getByRole("button", { name: gap }).click()
      await expectFits(page, `a gap's list ${gap}`)
      await app.locator(".chip").first().click()
      await app.locator(".st-blankown").fill("something I wrote myself here")
    }
    await app.getByRole("button", { name: "Close Then" }).click()
    await expectFits(page, "what pulled you back, filled")
    await next(page)
    await expectFits(page, "overview, one try")
    await app.getByRole("button", { name: "+ Add another try" }).click()
    await app.getByLabel("How old were you?").fill("20")
    await app.getByRole("button", { name: "1 day" }).click()
    await next(page)
    await next(page)
    await next(page)
    await expectFits(page, "overview, two tries")
  })
}

test("@phone the longest gap list fits a small phone (320 x 568)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const app = await openStory(page, "Gambling")
  await app.getByRole("button", { name: "Tried 2-5 times" }).click()
  await next(page)
  await next(page)
  await app.getByRole("button", { name: "+ Add a try" }).click()
  await app.getByLabel("How old were you?").fill("19")
  await app.getByRole("button", { name: "1 week" }).click()
  await next(page)
  await next(page)
  await app.getByRole("button", { name: /^I was:/ }).click()
  await app.locator(".st-blankown").fill("something I wrote myself here")
  await expectFits(page, "the where list on a small phone")
  // what did not fit is one tap away, in the same place, never below the buttons
  const shown = await app.locator(".st-drop .chip:visible").count()
  await app.locator(".st-more").click()
  await expectFits(page, "the rest of the where list on a small phone")
  expect(shown + (await app.locator(".st-drop .chip:visible").count())).toBe(await app.locator(".st-drop .chip").count())
  await app.locator(".st-more").click()
  await expect(app.locator(".st-drop .chip:visible")).toHaveCount(shown)
})

test("@phone Your story has no sideways scroll on a computer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const app = await openStory(page, "Alcohol")
  await app.getByRole("button", { name: "Tried 2-5 times" }).click()
  await next(page)
  await app.getByLabel("Your age now").fill("30")
  await app.getByLabel("When you started").fill("16")
  await next(page)
  await app.getByRole("button", { name: "+ Add a try" }).click()
  await app.getByLabel("How old were you?").fill("20")
  await app.getByRole("button", { name: "3 months" }).click()
  await next(page)
  await next(page)
  await next(page)
  await expectFits(page, "overview on a computer")
})

// His note of 21 Dec: sitting on Your story, the page reloaded and the hero in the picture went back to his level 1 look.
// The picture drew before the level bar was filled in. Only a reset may take the hero's look back.
test("@phone after a reload the hero in the picture keeps his level", async ({ page }) => {
  const app = await openStory(page, "Weed")
  await app.getByRole("button", { name: "Tried 2-5 times" }).click()
  await next(page)
  await app.getByLabel("When you started").fill("15")
  await app.getByLabel("Your age now").fill("29")
  const hero = app.locator(".sp-box .sp-hero")
  // the start steps and one tool done: level 3
  await page.evaluate(() => {
    const w = JSON.parse(localStorage.getItem("qfw3") || "{}")
    w.got = { pick: true, camp: true, why: true, qamt: true, qcost: true }
    w.tools = { past: true }
    w.lvl = 3
    localStorage.setItem("qfw3", JSON.stringify(w))
  })
  await page.reload()
  await expect(page.locator(".w-lv")).toHaveText("Level 3")
  await expect(hero).toHaveAttribute("data-level", "3")
})
