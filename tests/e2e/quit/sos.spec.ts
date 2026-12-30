/**
 * "CRAVING NOW?": his notes of 21 Dec 2026 on the preview (ids in ~/research/quit-preview/notes.jsonl):
 *   56f245f37aca breathing: the circle grew faster than his breaths; two minutes, then check the craving
 *   55db3a431647, 3c8a9b949278 back from a tool goes to the tools; the Back button says "Back to map"
 *   b19961de9c9a "What is it telling you?": type your own
 *   e785fd71fdc9 bubble wrap: instant, tactile
 *   e23e1ffc2aec path puzzle: 15 boards, random order, every one solvable
 * Code: src/quit/page/js/15-sos-tools.js. The boards' own proof (a solver on every board) is in
 * tests/unit/quit/pathPuzzle.test.ts; here the same solver plays them on the page.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"
import { solve, type PathPuzzle } from "../../support/pathPuzzle"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
})

async function openCraving(page: Page) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sos"]')?.click())
  await expect(page.getByRole("heading", { name: "Craving now?" })).toBeVisible()
}
const openTool = async (page: Page, name: RegExp) => {
  await page.getByRole("button", { name }).click()
}
const back = (page: Page) => page.locator("#app [data-testid=back]").last()

// ---- the clock ----
// His pick (22 Dec): the clock counts up, with no end time that could read as "now you may"; the line above it says
// most cravings pass within 15 minutes. Research: ~/.cache/daygame-research/notes-1221/sos-craving-clock.md.
test("@phone the craving clock counts up and never sends him on by itself", async ({ page }) => {
  await page.clock.install()
  await openCraving(page)
  await expect(page.getByText("Most cravings pass within 15 minutes")).toBeVisible()
  const clock = page.getByRole("timer")
  await expect(clock).toHaveText("0:00")
  await page.clock.runFor(16 * 60_000)
  await expect(clock).toHaveText("16:00")
  await expect(page.getByRole("heading", { name: "Craving now?" })).toBeVisible()
})

// ---- going back ----
test("@phone the Back button inside a craving tool goes to the tools, not past them", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^Breathe/)
  await expect(back(page)).toHaveText("Back to tools")
  await back(page).click()
  await expect(page.getByRole("button", { name: /^Bubble wrap/ })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Craving now?" })).toBeVisible()
})

test("@phone the arrow at the top inside a craving tool also goes to the tools", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^Bubble wrap/)
  await page.getByRole("button", { name: "Back", exact: true }).first().click()
  await expect(page.getByRole("button", { name: /^Path puzzle/ })).toBeVisible()
})

test("@phone on the tools the Back button says Back to map, and it goes to the map", async ({ page }) => {
  await openCraving(page)
  await expect(back(page)).toHaveText("Back to map")
  await back(page).click()
  await expect(page.getByRole("button", { name: "All places" })).toBeVisible()
})

test("@phone a person can open one tool after another, and each Back lands on the tools", async ({ page }) => {
  await openCraving(page)
  for (const name of [/^Bubble wrap/, /^Path puzzle/, /^What is it telling/]) {
    await openTool(page, name)
    await back(page).click()
    await expect(page.getByRole("button", { name: /^Breathe/ })).toBeVisible()
  }
})

// ---- breathing ----
/** Jumps the page's clock and lets it draw. runFor would draw every frame in between: 35 s for two minutes. */
async function skip(page: Page, ms: number) {
  await page.clock.fastForward(ms)
  await page.clock.runFor(100)
}
const orbScale = (page: Page) =>
  page.evaluate(() => {
    const m = /scale\(([\d.]+)\)/.exec((document.querySelector(".s2-orb") as HTMLElement).style.transform)
    return m ? Number(m[1]) : 0
  })

test("@phone breathing: four seconds into a breath in, the circle is still growing", async ({ page }) => {
  await page.clock.install()
  await openCraving(page)
  await openTool(page, /^Breathe/)
  await page.getByRole("button", { name: /^Start/ }).click()
  await page.clock.runFor(2000)
  const two = await orbScale(page)
  await page.clock.runFor(2000)
  const four = await orbScale(page)
  expect(four).toBeGreaterThan(two)
  expect(four).toBeLessThan(0.97) // the first version was full at 4 s, before his breath ended
})

test("@phone breathing at his own pace: after eight seconds of holding, the circle is still growing", async ({ page }) => {
  await page.clock.install()
  await openCraving(page)
  await openTool(page, /^Breathe/)
  await page.getByRole("button", { name: "Set my own pace" }).click()
  await page.getByRole("button", { name: /^Start/ }).click()
  const box = (await page.locator(".s2-orb").boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.clock.runFor(4000)
  const four = await orbScale(page)
  await page.clock.runFor(4000)
  const eight = await orbScale(page)
  await page.mouse.up()
  expect(eight).toBeGreaterThan(four)
  expect(eight).toBeLessThan(0.97)
})

test("@phone breathing ends after two minutes and asks how the craving is", async ({ page }) => {
  await page.clock.install()
  await openCraving(page)
  await openTool(page, /^Breathe/)
  await page.getByRole("button", { name: /^Start/ }).click()
  await skip(page, 60_000)
  await expect(page.getByText("How is the craving now?")).toBeHidden()
  await skip(page, 61_000)
  await expect(page.getByText("How is the craving now?")).toBeVisible()
  await expect(page.getByRole("button", { name: "Weaker or gone" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Still there" })).toBeVisible()
})

test("@phone breathing, still there: offers two more minutes or another tool", async ({ page }) => {
  await page.clock.install()
  await openCraving(page)
  await openTool(page, /^Breathe/)
  await page.getByRole("button", { name: /^Start/ }).click()
  await skip(page, 121_000)
  await page.getByRole("button", { name: "Still there" }).click()
  await expect(page.getByRole("button", { name: "Breathe two more minutes" })).toBeVisible()
  await page.getByRole("button", { name: "Another tool" }).click()
  await expect(page.getByRole("button", { name: /^Bubble wrap/ })).toBeVisible()
})

// ---- what is it telling you ----
test("@phone What is it telling you: his own words go at the top and get an answer", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^What is it telling/)
  const box = page.getByRole("textbox", { name: /in your words/ })
  await expect(box).toBeVisible()
  // the field is above the page's own list of thoughts
  const top = await box.boundingBox()
  const chip = await page.locator("#app .chips .chip").first().boundingBox()
  expect(top!.y).toBeLessThan(chip!.y)
  await box.fill("Just one will be fine")
  await page.getByRole("button", { name: "Answer it" }).click()
  await expect(page.locator("#app .tellans")).toContainText("I'm having the thought that Just one will be fine")
})

test("@phone What is it telling you: what he typed is kept with his answers", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^What is it telling/)
  await page.getByRole("textbox", { name: /in your words/ }).fill("I deserve a break")
  await page.getByRole("button", { name: "Answer it" }).click()
  const kept = await page.evaluate(() => sessionStorage.getItem("qfsos") ?? localStorage.getItem("qfsos"))
  expect(JSON.parse(kept ?? "{}").thoughts).toEqual(["I deserve a break"])
})

// His note (26 Dec): on a computer, with an answer open, the mouse wheel did nothing over the box; only the page's own
// scrollbar at the far right worked.
test("What is it telling you: on a computer the mouse wheel over the box scrolls down to the answer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 })
  await openCraving(page)
  await openTool(page, /^What is it telling/)
  await page.locator("#app .chips .chip").first().click()
  const end = page.locator("#app .tellans > :last-child")
  await expect(end).not.toBeInViewport()
  await page.locator("#app .chips .chip").first().hover()
  await page.mouse.wheel(0, 3000)
  await expect(end).toBeInViewport()
})

// ---- bubble wrap ----
test("@phone bubble wrap pops the moment the finger goes down, before it lifts", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^Bubble wrap/)
  const box = (await page.locator("#app .s2-b").first().boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect(page.locator("#app").getByText("1 popped")).toBeVisible()
  await page.mouse.up()
})

test("@phone bubble wrap makes no sound until he turns it on", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __made: number; AudioContext: new () => unknown }
    w.__made = 0
    const Real = w.AudioContext
    w.AudioContext = function (this: unknown) {
      w.__made++
      return new Real()
    } as unknown as new () => unknown
  })
  await openCraving(page)
  await openTool(page, /^Bubble wrap/)
  await expect(page.getByRole("button", { name: "Sound: off" })).toBeVisible()
  await page.locator("#app .s2-b").first().click()
  await page.locator("#app .s2-b").nth(1).click()
  await expect(page.locator("#app").getByText("2 popped")).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { __made: number }).__made)).toBe(0)
})

// ---- path puzzle ----
async function board(page: Page): Promise<PathPuzzle & { sides: number[] }> {
  return page.evaluate(() => {
    const grid = document.querySelector<HTMLElement>("#app .s2-grid")!
    const sides = [...grid.querySelectorAll<HTMLElement>(".s2-t")].map((t) => Number(t.dataset.sides))
    const n = Math.round(Math.sqrt(sides.length))
    const g = Array.from({ length: n }, (_, r) => sides.slice(r * n, r * n + n).map((m) => m.toString(16)).join(""))
    return { n, from: Number(grid.dataset.from), to: Number(grid.dataset.to), g, sides }
  })
}
/** Plays the board on the page with the separate solver: taps each tile as many times as the solver says. */
async function playBoard(page: Page) {
  const b = await board(page)
  const turns = solve(b)
  expect(turns, "the board shown has a solution").not.toBeNull()
  const flat = turns!.flat()
  const tiles = page.locator("#app .s2-t")
  for (let i = 0; i < flat.length; i++) for (let k = 0; k < flat[i]; k++) await tiles.nth(i).click()
  await expect(page.locator("#app").getByText(/^Path clear in/)).toBeVisible()
}

test("@phone path puzzle: playing the solver's turns clears the path", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^Path puzzle/)
  await playBoard(page)
})

test("@phone path puzzle: all 15 boards come before any comes twice, and every one clears", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^Path puzzle/)
  const seen: string[] = []
  for (let i = 0; i < 15; i++) {
    const b = await board(page)
    seen.push(`${b.from}/${b.to}/${b.g.join("")}`)
    await playBoard(page)
    if (i < 14) await page.getByRole("button", { name: "New puzzle" }).click()
  }
  expect(new Set(seen).size).toBe(15)
})

// ---- his rule: one phone screen, small phones too ----
for (const [w, h] of [
  [360, 640],
  [320, 568],
] as const) {
  for (const name of [/^Breathe/, /^Bubble wrap/, /^What is it telling/, /^Path puzzle/]) {
    test(`@phone ${name.source.slice(1)} fits a ${w}x${h} phone without scrolling the page`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await openCraving(page)
      await openTool(page, name)
      // the panel takes its height one frame after it opens, so wait for the page to settle
      await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollHeight <= window.innerHeight + 1)).toBe(true)
    })
  }
}

// ---- "How strong is it now?" (his pick, 26 Dec) ----
const throughIt = async (page: Page) => {
  await page.getByRole("button", { name: "I'm through it" }).click()
  await expect(page.getByRole("heading", { name: "How strong is it now?" })).toBeVisible()
}
const rate = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click()

test("@phone after a craving no strength is chosen for him", async ({ page }) => {
  await openCraving(page)
  await throughIt(page)
  await expect(page.locator("#app [aria-pressed=true]")).toHaveCount(0)
})

test("@phone a craving still strong offers tools he has not tried this time, and opens the one he taps", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^Ride the wave/)
  // his note, 28 Dec 2026: "Drop the read aloud button, it also sounds very bad"
  await expect(page.getByRole("button", { name: /read aloud/i })).toHaveCount(0)
  await throughIt(page)
  await rate(page, "Strong")
  await expect(page.getByRole("button", { name: /^Ride the wave/ })).toHaveCount(0)
  await openTool(page, /^Move/)
  await expect(page.getByRole("heading", { name: "Move" })).toBeVisible()
})

test("@phone See all tools shows every tool, also when he came from inside one", async ({ page }) => {
  await openCraving(page)
  await openTool(page, /^Bubble wrap/)
  await throughIt(page)
  await rate(page, "Medium")
  await page.getByRole("button", { name: "See all tools" }).click()
  await expect(page.getByRole("button", { name: /^Path puzzle/ })).toBeVisible()
})

test("@phone going back from a counted craving takes the count back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openCraving(page)
  await throughIt(page)
  await rate(page, "Weak")
  await page.getByRole("button", { name: "Count it as ridden out" }).click()
  await expect(page.getByRole("img", { name: /Cravings ridden out: 1\.$/ })).toBeVisible()
  await page.getByRole("button", { name: "Back", exact: true }).first().click()
  await page.getByRole("button", { name: "Count it as ridden out" }).click()
  await expect(page.getByRole("img", { name: /Cravings ridden out: 1\.$/ })).toBeVisible()
})

test("@phone a counted craving ends with the small world, and tapping it goes to the map", async ({ page }) => {
  await openCraving(page)
  await throughIt(page)
  await rate(page, "Gone")
  await page.getByRole("button", { name: "Count it as ridden out" }).click()
  await page.getByRole("button", { name: "Tap the world to go on" }).click()
  await expect(page.getByRole("button", { name: "All places" })).toBeVisible()
})

test("@phone I used opens Had a slip?", async ({ page }) => {
  await openCraving(page)
  await throughIt(page)
  await page.getByRole("button", { name: "I used" }).click()
  await expect(page.getByRole("heading", { name: "Had a slip?" })).toBeVisible()
})

for (const [w, h] of [
  [360, 640],
  [320, 568],
] as const) {
  test(`@phone a strong craving's help fits a ${w}x${h} phone without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openCraving(page)
    await throughIt(page)
    await rate(page, "Very strong")
    await expect(page.getByRole("button", { name: "I used" })).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1)
  })
}

// ---- the gum tip (his word on gum and lozenges: "not the vibe") ----
test("@phone Craving now offers no gum or lozenge tip, on the tools or after ten minutes", async ({ page }) => {
  await openCraving(page)
  await expect(page.locator("#app")).not.toContainText(/\bgum\b|lozenge/i)
  await page.getByRole("button", { name: /^Set up for later/ }).click()
  await expect(page.locator("#app")).not.toContainText(/\bgum\b|lozenge/i)
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sosmore"]')?.click())
  await page.getByRole("button", { name: "Strong", exact: true }).click()
  await expect(page.getByText("Cravings come in waves")).toBeVisible()
  await expect(page.locator("#app")).not.toContainText(/\bgum\b|lozenge/i)
})
