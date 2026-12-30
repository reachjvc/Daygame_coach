/**
 * THE IF-THEN PLAN ("things to do instead"), walked as a visitor on a phone.
 *
 * His asks (19-20 Dec): one risky moment per tab; things to do instead bunched into six kinds and opened in a sheet; a
 * line that 2-5 alternatives is great; his own lines; every addiction gets moments, not only smokers; and "on this step,
 * we should have the users information of what has previously helped them": what helped him before is ready to tap, and
 * what pulled him back makes the moments. Every screen fits a 360 x 640 phone with no scrolling.
 * What the screen keeps, and where its moments come from: src/quit/ifthen/core.ts. It is built into `public/quit-tool.html`.
 */
import type { Locator, Page } from "@playwright/test"
import type { Stories } from "@/src/quit/story/core"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

/** A story as Your story keeps it: two tries that ended at home alone, stressed or bored, thinking "just one". */
const STORY: Stories = {
  weed: {
    v: 1,
    tried: "2-5",
    triedN: null,
    first: 16,
    habit: 18,
    now: 29,
    tries: [
      {
        age: 24,
        days: 30,
        made: "Counting my days every morning",
        madeIds: ["exercise", "told"],
        where: { ids: ["alone"], own: "" },
        feel: { ids: ["bored"], own: "" },
        think: { ids: ["one"], own: "" },
        after: { ids: [], own: "" },
      },
      {
        age: 27,
        days: 60,
        made: "",
        madeIds: ["exercise"],
        where: { ids: ["alone"], own: "" },
        feel: { ids: ["stressed"], own: "" },
        think: { ids: [], own: "" },
        after: { ids: [], own: "" },
      },
    ],
  },
}

interface Setup {
  story?: Stories
  /** a saved answer set of the page to start from (the page fills in the rest) */
  answers?: Record<string, unknown>
}

/** The plan screen, as a visitor who picked `add`. */
async function openPlan(page: Page, add: string, product?: string, setup: Setup = {}) {
  await page.addInitScript(
    ([story, answers]) => {
      // the page ignores a tap in the first moment a screen shows; the offer to save shows once per tab
      ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
      sessionStorage.setItem("quit-offer", "1")
      if (story && !localStorage.getItem("qfstory")) localStorage.setItem("qfstory", story)
      if (answers && !localStorage.getItem("qf4")) localStorage.setItem("qf4", answers)
    },
    [setup.story ? JSON.stringify({ v: 1, stories: setup.story }) : null, setup.answers ? JSON.stringify(setup.answers) : null],
  )
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  if (!setup.answers) {
    await app.locator(".tile", { hasText: add }).first().click()
    if (product) await app.locator(".tile", { hasText: product }).first().click()
  }
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="ifthen"]')?.click())
  await expect(app.getByRole("group", { name: "Risky moments" })).toBeVisible()
  return app
}

const tab = (app: Locator, name: string | RegExp) => app.getByRole("group", { name: "Risky moments" }).getByRole("button", { name })
const tile = (app: Locator, name: string) => app.locator(".iv-tile", { hasText: name })
const sheet = (page: Page) => page.getByRole("dialog")
const picks = (app: Locator) => app.locator(".iv-pk")

/** The page does not scroll: its whole height is the window's. */
const fitsOneScreen = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)

/** What the page has kept of the plan, as the page keeps it. */
const kept = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("qf4")
    return raw ? (JSON.parse(raw).it2 as Record<string, { picks: Record<string, string[]>; own: string[] }> | undefined) : undefined
  })

for (const add of ["Alcohol", "Weed", "Porn", "Gambling", "Gaming", "Phone & social media", "Something else"]) {
  test(`@phone ${add} gets moments to start with, and none of them speaks of smoke`, async ({ page }) => {
    const app = await openPlan(page, add)
    await expect(app.locator(".iv-tab:not(.iv-edit)")).toHaveCount(3)
    expect(await app.innerText()).not.toMatch(/cigarette|smok|nicotine|vape/i)
  })
}

test("@phone a smoker's moments are the ones he ticked on the step before, with our lines for each", async ({ page }) => {
  const app = await openPlan(page, "Nicotine", "Cigarettes", { answers: { add: "nicotine", prods: ["cigarettes"], moments: ["after-food", "coffee"], tool: "ifthen", at: "ifthen", rv: 2 } })
  await expect(tab(app, "After a meal")).toBeVisible()
  await expect(tab(app, "With coffee")).toBeVisible()
  await expect(app.getByText("If I've just eaten, then I…")).toBeVisible()
  await tile(app, "For this moment").click()
  await expect(sheet(page).locator(".iv-c").first()).toBeVisible()
})

test("@phone someone who vapes is offered nothing about smoke, in any tile", async ({ page }) => {
  const moments = ["after-food", "coffee", "work-break"]
  const app = await openPlan(page, "Nicotine", undefined, { answers: { add: "nicotine", prods: ["vape"], moments, tool: "ifthen", at: "ifthen", rv: 2 } })
  for (let i = 0; i < moments.length; i++) {
    await app.locator(".iv-tab").nth(i).click()
    for (const name of ["For this moment", "Move", "Eat or drink", "Keep your hands busy", "Calm your mind", "Something else"]) {
      const t = tile(app, name)
      if (!(await t.count())) continue
      await t.click()
      expect(await sheet(page).innerText(), name).not.toMatch(/smok|cigar/i)
      await sheet(page).getByRole("button", { name: "Done" }).click()
    }
  }
})

test("@phone a plan with no story fits the screen, and has no 'worked before'", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
  await expect(tile(app, "Worked before")).toHaveCount(0)
  await expect(app.locator(".iv-story")).toHaveCount(0)
})

test("@phone picking two things ticks the line that 2-5 alternatives is great", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await expect(app.getByText("Having 2-5 alternatives is great.")).toBeVisible()
  await tile(app, "Move").click()
  const lines = sheet(page).locator(".iv-c")
  await lines.nth(0).click()
  await lines.nth(1).click()
  await expect(sheet(page).getByText("Having 2-5 alternatives is great. ✓")).toBeVisible()
  await sheet(page).getByRole("button", { name: "Done" }).click()
  await expect(picks(app)).toHaveCount(2)
})

test("@phone Next walks through his moments one by one, then only the small world is left", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  const next = app.locator(".foot").getByRole("button", { name: /^Next: / })
  const current = app.getByRole("group", { name: "Risky moments" }).getByRole("button", { pressed: true })
  const names = await app.locator(".iv-tab:not(.iv-edit)").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")!))
  await expect(current).toHaveAccessibleName(names[0])
  for (const name of names.slice(1)) {
    await expect(next).toHaveText("Next: " + name)
    await next.click()
    await expect(current).toHaveAccessibleName(name)
  }
  await expect(app.getByRole("button", { name: "Tap the world to go on" })).toBeVisible()
  await expect(next).toHaveCount(0)
})

test("@phone a tap on the world leaves the plan from the first moment, with nothing filled in", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await expect(app.getByText("0 of 3 done")).toBeVisible()
  await app.getByRole("button", { name: "Tap the world to go on" }).click()
  await expect(app.locator(".iv")).toHaveCount(0)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("qf4")!).at)).toBe("menu")
})

test("@phone a moment with a pick is marked done and counted", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await expect(app.getByText("0 of 3 done")).toBeVisible()
  await tile(app, "Move").click()
  await sheet(page).locator(".iv-c").first().click()
  await sheet(page).getByRole("button", { name: "Done" }).click()
  await expect(app.getByText("1 of 3 done")).toBeVisible()
  await expect(tab(app, "Bored, done")).toBeVisible()
})

test("@phone Back goes to the moment before", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await app.locator(".foot").getByRole("button", { name: /^Next: / }).click()
  await expect(tab(app, "Bored")).toHaveAttribute("aria-pressed", "false")
  await app.locator(".foot").getByRole("button", { name: "Back" }).click()
  await expect(tab(app, "Bored")).toHaveAttribute("aria-pressed", "true")
})

test("@phone more than five picks says 2-5 is easier to remember", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await tile(app, "Move").click()
  const lines = sheet(page).locator(".iv-c")
  for (let i = 0; i < 6; i++) await lines.nth(i).click()
  await expect(sheet(page).getByText("2-5 is easier to remember when it counts.")).toBeVisible()
})

test("@phone a pick comes off with its cross, and the count goes down", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await tile(app, "Move").click()
  await sheet(page).locator(".iv-c").first().click()
  await sheet(page).getByRole("button", { name: "Done" }).click()
  await expect(picks(app)).toHaveCount(1)
  await picks(app).first().click()
  await expect(picks(app)).toHaveCount(0)
})

test("@phone each moment keeps its own picks", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await tile(app, "Move").click()
  await sheet(page).locator(".iv-c").first().click()
  await sheet(page).getByRole("button", { name: "Done" }).click()
  await tab(app, /^Feeling down/).click()
  await expect(picks(app)).toHaveCount(0)
  await tab(app, /^Bored/).click()
  await expect(picks(app)).toHaveCount(1)
})

test("@phone a line he types is picked at once and stays on offer for his other moments", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await tile(app, "Your own").click()
  await sheet(page).getByLabel("Add your own").fill("Call my brother")
  await sheet(page).getByRole("button", { name: "Add" }).click()
  await sheet(page).getByRole("button", { name: "Done" }).click()
  await expect(picks(app).filter({ hasText: "Call my brother" })).toHaveCount(1)
  await tab(app, /^Feeling down/).click()
  await expect(picks(app)).toHaveCount(0)
  await tile(app, "Your own").click()
  await expect(sheet(page).getByRole("button", { name: "Call my brother", exact: true })).toHaveAttribute("aria-pressed", "false")
})

// His note (28 Dec 2026): "if they choose "keep their hands busy" they also need to be able to write their own way of doing it".
test("@phone he writes his own way to keep his hands busy, and it stays with that kind", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await tile(app, "Keep your hands busy").click()
  await sheet(page).getByLabel("Or write your own way").fill("Fix my bike")
  await sheet(page).getByRole("button", { name: "Add" }).click()
  await expect(sheet(page).getByRole("button", { name: "Fix my bike", exact: true })).toHaveAttribute("aria-pressed", "true")
  await sheet(page).getByRole("button", { name: "Done" }).click()
  await expect(picks(app).filter({ hasText: "Fix my bike" })).toHaveCount(1)
  await tab(app, /^Feeling down/).click()
  await tile(app, "Keep your hands busy").click()
  await expect(sheet(page).getByRole("button", { name: "Fix my bike", exact: true })).toHaveAttribute("aria-pressed", "false")
})

test("@phone a line he typed can be deleted for good", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await tile(app, "Your own").click()
  await sheet(page).getByLabel("Add your own").fill("Call my brother")
  await sheet(page).getByRole("button", { name: "Add" }).click()
  await sheet(page).getByRole("button", { name: "Delete Call my brother" }).click()
  await expect(sheet(page).getByRole("button", { name: "Call my brother", exact: true })).toHaveCount(0)
  await sheet(page).getByRole("button", { name: "Done" }).click()
  await expect(picks(app)).toHaveCount(0)
})

test("@phone the picks are still there after the page is opened again", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await tile(app, "Move").click()
  await sheet(page).locator(".iv-c").first().click()
  await sheet(page).getByRole("button", { name: "Done" }).click()
  const before = await kept(page)
  expect(before?.weed.picks.bored).toHaveLength(1)
  await page.reload()
  await expect(picks(page.locator("#app"))).toHaveCount(1)
})

test("@phone the one pick per moment the old screen kept shows as a pick", async ({ page }) => {
  const app = await openPlan(page, "Nicotine", undefined, {
    answers: { add: "nicotine", prods: ["cigarettes"], moments: ["stress"], it: { "m-stress": "Ten slow breaths before you decide anything." }, tool: "ifthen", at: "ifthen", rv: 2 },
  })
  await expect(picks(app)).toHaveCount(1)
  await expect(picks(app).first()).toContainText("Ten slow breaths")
})

test("@phone a plan of a user who told no story, but quit before, still has no story", async ({ page }) => {
  const app = await openPlan(page, "Weed", undefined, { story: { weed: { v: 1, tried: "once", triedN: null, first: null, habit: null, now: null, tries: [] } } })
  await expect(app.locator(".iv-story")).toHaveCount(0)
  await expect(tab(app, /^Bored/)).toBeVisible()
})

test.describe("with a story", () => {
  test("@phone his story shows on top: what helped him before", async ({ page }) => {
    const app = await openPlan(page, "Weed", undefined, { story: STORY })
    await expect(app.locator(".iv-story")).toContainText("What helped before")
    await expect(app.locator(".iv-story")).toContainText("Exercise")
  })

  test("@phone what pulled him back is on the tabs, most often first, with how often it did", async ({ page }) => {
    const app = await openPlan(page, "Weed", undefined, { story: STORY })
    const tabs = app.locator(".iv-tab")
    await expect(tabs.first()).toContainText("Home alone")
    await expect(app.getByText("This pulled you back in all 2 of your tries.")).toBeVisible()
    await tab(app, "Bored").click()
    await expect(app.getByText("This pulled you back in 1 of your 2 tries.")).toBeVisible()
  })

  test("@phone what helped him is the first tile, in plan words, and a tap picks it", async ({ page }) => {
    const app = await openPlan(page, "Weed", undefined, { story: STORY })
    await expect(app.locator(".iv-tile").first()).toContainText("Worked before")
    await app.locator(".iv-tile").first().click()
    await expect(sheet(page).getByRole("button", { name: "Go for a walk or a run" })).toBeVisible()
    await expect(sheet(page).getByRole("button", { name: "Text someone who knows" })).toBeVisible()
    // his own words are the reminder on top, never a thing to tap
    await expect(sheet(page).getByRole("button", { name: "Counting my days every morning" })).toHaveCount(0)
    await expect(app.locator(".iv-story")).toContainText("Counting my days")
    await sheet(page).getByRole("button", { name: "Go for a walk or a run" }).click()
    await sheet(page).getByRole("button", { name: "Done" }).click()
    await expect(picks(app).first()).toContainText("Go for a walk or a run")
  })

  test("@phone the empty box points to what helped him before", async ({ page }) => {
    const app = await openPlan(page, "Weed", undefined, { story: STORY })
    await expect(app.getByText("Nothing yet. Try “Worked before”.")).toBeVisible()
  })

  test("@phone the story opens in a sheet with both lists", async ({ page }) => {
    const app = await openPlan(page, "Weed", undefined, { story: STORY })
    await app.locator(".iv-story").click()
    await expect(sheet(page).getByText("What helped you before")).toBeVisible()
    await expect(sheet(page).getByText("What pulled you back")).toBeVisible()
    await expect(sheet(page).getByText("Home alone (2 tries)")).toBeVisible()
  })

  test("@phone it fits the screen, even with a line under the moment", async ({ page }) => {
    await openPlan(page, "Weed", undefined, { story: STORY })
    expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
  })

  test("@phone a smoker with a story gets what pulled him back first, then the moments he ticked before", async ({ page }) => {
    const story: Stories = { nicotine: { ...STORY.weed } }
    const app = await openPlan(page, "Nicotine", undefined, {
      story,
      answers: { add: "nicotine", prods: ["cigarettes"], moments: ["coffee"], tool: "ifthen", at: "ifthen", rv: 2 },
    })
    await expect(app.locator(".iv-tab").first()).toContainText("Home alone")
    await expect(tab(app, "With coffee")).toBeVisible()
    expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
  })
})

for (const withStory of [false, true]) {
  test(`@phone it fits a small 320 x 568 phone on every moment, ${withStory ? "with" : "without"} his story`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    const app = await openPlan(page, "Weed", undefined, { story: withStory ? STORY : undefined })
    const tabs = app.locator(".iv-tab:not(.iv-edit)")
    const n = await tabs.count()
    expect(n).toBeGreaterThanOrEqual(3)
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click()
      expect(await fitsOneScreen(page), `moment ${i + 1} of ${n}`).toBeLessThanOrEqual(0)
    }
  })
}

test("@phone nothing runs sideways on a wide screen, and the title shows", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const app = await openPlan(page, "Weed", undefined, { story: STORY })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  await expect(app.getByRole("heading", { name: "Your if-then plan" })).toBeVisible()
})

/* ---------- the screen before: which moments will be hardest in the first weeks (his ask, 21 Dec) ---------- */

/** His own story: back after a party, and after seeing a friend take snus. */
const HIS: Stories = {
  nicotine: {
    v: 1,
    tried: "2-5",
    triedN: null,
    first: 17,
    habit: 20,
    now: 30,
    tries: [
      { age: 27, days: 40, made: "", madeIds: [], where: { ids: ["night"], own: "" }, feel: { ids: [], own: "" }, think: { ids: [], own: "" }, after: { ids: [], own: "" } },
      { age: 29, days: 20, made: "", madeIds: [], where: { ids: [], own: "seeing a friend take snus" }, feel: { ids: [], own: "" }, think: { ids: [], own: "" }, after: { ids: [], own: "" } },
    ],
  },
}

async function openHard(page: Page, story?: Stories) {
  const app = await openPlan(page, "Nicotine", undefined, { story, answers: { add: "nicotine", prods: ["vape"], tool: "ifthen", at: "ifthen", rv: 2 } })
  await app.getByRole("button", { name: "Change moments" }).click()
  await expect(app.getByRole("heading", { name: "Which moments will be hardest in your first weeks?" })).toBeVisible()
  return app
}
const pulled = (app: Locator) => app.getByRole("group", { name: "Past tries show these may be hard" })

test("@phone what pulled him back is on top, in his words, already ticked", async ({ page }) => {
  const app = await openHard(page, HIS)
  await expect(pulled(app).getByRole("button", { name: /A party or night out/, pressed: true })).toBeVisible()
  await expect(pulled(app).getByRole("button", { name: /Seeing a friend take snus/, pressed: true })).toBeVisible()
  expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
})

test("@phone each ticked moment, and one he typed, becomes a tab of the plan; an untick stays off", async ({ page }) => {
  const app = await openHard(page, HIS)
  await pulled(app).getByRole("button", { name: /A party or night out/ }).click()
  await app.getByRole("button", { name: "With a coffee" }).click()
  await app.getByRole("textbox", { name: "Another moment" }).fill("A friend lights up next to me")
  await app.getByRole("button", { name: "Add" }).click()
  await app.locator(".foot button").last().click()
  const tabs = app.getByRole("group", { name: "Risky moments" })
  await expect(tabs).toBeVisible()
  await expect(tab(app, /Seeing a friend take/)).toBeVisible()
  await expect(tab(app, "With coffee")).toBeVisible()
  await expect(tab(app, /A friend lights up/)).toBeVisible()
  await expect(tab(app, "Night out")).toHaveCount(0)
})

test("@phone someone quitting weed gets the screen too, with nothing about smoke", async ({ page }) => {
  const app = await openPlan(page, "Weed")
  await app.getByRole("button", { name: "Change moments" }).click()
  await expect(app.getByRole("group", { name: "Moments people expect" }).getByRole("button")).toHaveCount(6)
  expect(await app.innerText()).not.toMatch(/cigarette|smok|nicotine|vape/i)
})

test("@phone the screen fits a small 320 x 568 phone with his story and a typed moment", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const app = await openHard(page, HIS)
  await app.getByRole("textbox", { name: "Another moment" }).fill("A friend lights up next to me")
  await app.getByRole("button", { name: "Add" }).click()
  await expect(app.getByRole("button", { name: "Remove A friend lights up next to me" })).toBeVisible()
  expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
})

/* ---------- the review's test user: Tom, 28, weed, three tries (his "Fix it" list, 21 Dec) ---------- */

const aTry = (t: Partial<Stories[string]["tries"][number]>) => ({ age: null, days: null, made: "", madeIds: [], where: { ids: [], own: "" }, feel: { ids: [], own: "" }, think: { ids: [], own: "" }, after: { ids: [], own: "" }, ...t })
const TOM: Stories = {
  weed: {
    v: 1,
    tried: "2-5",
    triedN: null,
    first: 16,
    habit: 18,
    now: 28,
    tries: [
      aTry({ age: 24, days: 21, made: "Holiday with my parents for 3 weeks, there was none there", madeIds: ["trip"], where: { ids: ["night", "friends"], own: "" }, feel: { ids: ["good"], own: "" }, think: { ids: ["one"], own: "" } }),
      aTry({ age: 26, days: 60, made: "Deleted my dealer's number and went to the gym every day", madeIds: ["decided"], where: { ids: ["alone"], own: "" }, feel: { ids: ["bored"], own: "" }, think: { ids: ["deserve"], own: "" } }),
      aTry({ age: 27, days: 9, made: "Told my girlfriend Lisa", madeIds: ["told"], where: { ids: [], own: "awake in bed at 2am" }, feel: { ids: [], own: "restless, couldn't sleep" }, think: { ids: ["notbad"], own: "" } }),
    ],
  },
}

test.describe("Tom, three tries", () => {
  test.use({ viewport: { width: 320, height: 568 } })

  async function openTom(page: Page) {
    const app = await openPlan(page, "Weed", undefined, { story: TOM })
    await app.getByRole("button", { name: "Change moments" }).click()
    await expect(app.getByRole("heading", { name: "Which moments will be hardest in your first weeks?" })).toBeVisible()
    return app
  }

  test("@phone every moment he told is listed, thoughts too, whole, and the 6 told most often are ticked, on one small screen", async ({ page }) => {
    const app = await openTom(page)
    const told = app.getByRole("group", { name: "Past tries show these may be hard" })
    await expect(told.getByRole("button")).toHaveCount(9)
    await expect(told.getByRole("button", { name: /“I deserve it”/ })).toBeVisible()
    await expect(told.getByRole("button", { name: /Restless, can't sleep/ })).toBeVisible()
    await expect(told.getByRole("button", { pressed: true })).toHaveCount(6)
    expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
  })

  test("@phone every tab of the plan is on screen, none hides off the edge, and the plan fits one screen", async ({ page }) => {
    const app = await openTom(page)
    await app.getByRole("group", { name: "Past tries show these may be hard" }).getByRole("button", { name: /Awake in bed at 2am/ }).click()
    await app.locator(".foot button").last().click()
    const tabs = app.getByRole("group", { name: "Risky moments" })
    await expect(tabs.getByRole("button")).toHaveCount(8)
    const edge = await tabs.evaluate((el) => {
      const right = el.getBoundingClientRect().right
      return [...el.querySelectorAll("button")].every((b) => b.getBoundingClientRect().right <= right + 1 && b.getBoundingClientRect().left >= 0)
    })
    expect(edge).toBe(true)
    expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
  })

  test("@phone what helped before is the words at the top, and the things to tap fit the moment", async ({ page }) => {
    const app = await openTom(page)
    await app.getByRole("group", { name: "Past tries show these may be hard" }).getByRole("button", { name: /Awake in bed at 2am/ }).click()
    await app.locator(".foot button").last().click()
    await expect(app.locator(".iv-story")).toContainText("Holiday with my parents")
    await tab(app, /Awake in bed/).click()
    await tile(app, "Worked before").click()
    const chips = sheet(page).locator(".iv-c")
    await expect(chips.first()).toHaveText("Text someone who knows")
    await expect(sheet(page).getByRole("button", { name: /Holiday with my parents/ })).toHaveCount(0)
  })
})

/* ---------- his notes on the live tool (21 Dec): looking ahead, what fits the moment, a longer line, every tab with lines ---------- */

/** What he entered as a vaper: typed lines that read like the past, "that i deserved it" and the tapped "I deserve it", and a parents trip that got him started. */
const NOTE_STORY: Stories = {
  nicotine: {
    v: 1,
    tried: "2-5",
    triedN: null,
    first: 17,
    habit: 20,
    now: 30,
    tries: [
      { age: 27, days: 40, made: "Parents trip, I decided on it", madeIds: ["trip"], where: { ids: [], own: "at a party" }, feel: { ids: [], own: "too much work" }, think: { ids: ["deserve"], own: "i would just stop" }, after: { ids: [], own: "" } },
      { age: 29, days: 20, made: "", madeIds: [], where: { ids: ["friends"], own: "that i deserved it" }, feel: { ids: [], own: "Too much work" }, think: { ids: [], own: "" }, after: { ids: [], own: "" } },
    ],
  },
}

test.describe("his notes of 21 Dec", () => {
  test("@phone the moments from his past tries are ticked, say 'I deserve it' once, and 'too much work' once", async ({ page }) => {
    const app = await openHard(page, NOTE_STORY)
    const told = pulled(app)
    await expect(told.getByRole("button", { name: /deserve/i })).toHaveCount(1)
    await expect(told.getByRole("button", { name: /too much work/i })).toHaveCount(1)
    const all = await told.getByRole("button").count()
    await expect(told.getByRole("button", { pressed: true })).toHaveCount(all)
    expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
  })

  test("@phone nothing pulled in from his past reads like the past", async ({ page }) => {
    const app = await openHard(page, NOTE_STORY)
    expect(await pulled(app).innerText()).not.toMatch(/\bwere\b|deserved/i)
  })

  test("@phone every ticked moment is a tab, and every tab has lines for that moment", async ({ page }) => {
    const app = await openHard(page, NOTE_STORY)
    const n = await pulled(app).getByRole("button", { pressed: true }).count()
    await app.locator(".foot button").last().click()
    const tabs = app.locator(".iv-tab:not(.iv-edit)")
    await expect(tabs).toHaveCount(n)
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click()
      await tile(app, "For this moment").click()
      expect(await sheet(page).locator(".iv-c").count(), `tab ${i + 1}`).toBeGreaterThanOrEqual(4)
      await sheet(page).getByRole("button", { name: "Done" }).click()
    }
  })

  test("@phone at a party, a vaper is offered 'tell the people there that I'm not vaping'", async ({ page }) => {
    const app = await openHard(page, NOTE_STORY)
    await pulled(app).getByRole("button", { name: /At a party/ }).waitFor()
    await app.locator(".foot button").last().click()
    await tab(app, /At a party/).click()
    await tile(app, "For this moment").click()
    await expect(sheet(page).getByRole("button", { name: "Tell the people there that I'm not vaping tonight" })).toBeVisible()
  })

  test("@phone a trip that got him started is not offered at a party, but 'I decided' is", async ({ page }) => {
    const app = await openHard(page, NOTE_STORY)
    await app.locator(".foot button").last().click()
    await tab(app, /At a party/).click()
    await tile(app, "Worked before").click()
    await expect(sheet(page).getByRole("button", { name: /trip/i })).toHaveCount(0)
    await expect(sheet(page).getByRole("button", { name: "Remind myself I've decided" })).toBeVisible()
    await sheet(page).getByRole("button", { name: "Done" }).click()
    await expect(app.locator(".iv-story")).toContainText("Parents trip")
  })

  test("@phone a long line of his own fits in the box, is kept whole and shows on the screen", async ({ page }) => {
    const line = "tell the people at the party that I will not be vaping any more tonight, thanks"
    const app = await openPlan(page, "Weed")
    await tile(app, "Your own").click()
    await sheet(page).getByLabel("Add your own").fill(line)
    await expect(sheet(page).getByLabel("Add your own")).toHaveValue(line)
    await sheet(page).getByRole("button", { name: "Add" }).click()
    await sheet(page).getByRole("button", { name: "Done" }).click()
    await expect(picks(app).first()).toContainText("tell the people at the party")
    expect((await kept(page))?.weed.own).toEqual([line])
    expect(await fitsOneScreen(page)).toBeLessThanOrEqual(0)
  })

  test.describe("on a small phone", () => {
    test.use({ viewport: { width: 320, height: 568 } })
    test("@phone his plan with all his moments, and a long line picked, fits one screen on every tab", async ({ page }) => {
      const app = await openHard(page, NOTE_STORY)
      await app.locator(".foot button").last().click()
      const tabs = app.locator(".iv-tab:not(.iv-edit)")
      const n = await tabs.count()
      await tile(app, "Your own").click()
      await sheet(page).getByLabel("Add your own").fill("tell the people at the party that I will not be vaping any more tonight, thanks")
      await sheet(page).getByRole("button", { name: "Add" }).click()
      await sheet(page).getByRole("button", { name: "Done" }).click()
      for (let i = 0; i < n; i++) {
        await tabs.nth(i).click()
        // the small world under the plan sizes itself to the room left in the next frame
        await expect.poll(() => fitsOneScreen(page), { message: `tab ${i + 1} of ${n}` }).toBeLessThanOrEqual(0)
      }
    })
  })
})
