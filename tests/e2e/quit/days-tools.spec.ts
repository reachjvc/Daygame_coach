/**
 * THE DAY-TO-DAY TOOLS ON /quit: Had a slip?, Daily check-in, Your record (source src/quit/page/js/20-screens.js).
 *
 * His notes (21 Dec): the slip tool must not list the beliefs he already picked, he types his own words and sees his
 * earlier slips again; the evening check-in has no "step 1" before it and no "just as you guessed" line, while the
 * morning promise stays and shows on Your record; "What helps besides apps" is gone.
 *
 * The page keeps its answers under the storage key "qf4". The clock is frozen at 21 Dec 2026 so "today" is known.
 */
import type { Locator, Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

const TODAY = "2026-12-21"

/** Open the page at a screen as a vape user on day 2 (day 1 was 20 Dec), at the given hour of 21 Dec. */
async function openAt(page: Page, at: string, tool: string, extra: Record<string, unknown> = {}, hour = 12) {
  await page.clock.install({ time: new Date(2026, 11, 21, hour, 0, 0) })
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.goto("/quit")
  const answers = { add: "nicotine", prods: ["vape"], amtDone: true, rv: 2, start: "2026-12-20", at, tool, ...extra }
  await page.evaluate((a) => localStorage.setItem("qf4", JSON.stringify(a)), answers)
  await page.reload()
  await expect(page.locator("#app .scr")).toBeVisible()
  return page.locator("#app")
}

const kept = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("qf4") || "{}") as Record<string, any>) // eslint-disable-line @typescript-eslint/no-explicit-any

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)

test("@phone the menu no longer offers What helps besides apps", async ({ page }) => {
  const app = await openAt(page, "menu", "")
  await expect(app.locator(".mrow").first()).toBeAttached()
  expect(await page.evaluate(() => document.body.textContent)).not.toContain("What helps besides apps")
  await expect(page.locator('.map button[data-k="slip"]')).toHaveCount(1)
  await expect(page.locator('.map button[data-k="besides"]')).toHaveCount(0)
})

test("@phone the slip screen asks in his own words: two boxes and three When chips, no belief list", async ({ page }) => {
  const app = await openAt(page, "slip", "slip", { rate: { relax: 5, focus: 5 }, picks: ["relax"] })
  await expect(app.locator("#slip-where")).toBeVisible()
  await expect(app.locator("#slip-voice")).toBeVisible()
  await expect(app.locator(".chip")).toHaveCount(3)
  expect(await app.innerText()).not.toMatch(/helps me|just one won/i)
})

test("@phone a slip he types is shown back on the next screen and kept", async ({ page }) => {
  const app = await openAt(page, "slip", "slip")
  await app.getByRole("button", { name: "Yesterday" }).click()
  await app.locator("#slip-where").fill("Late at night, alone")
  await app.locator("#slip-voice").fill("Nobody will know")
  await app.getByRole("button", { name: "See what it tells you" }).click()
  await expect(app.getByText("Late at night, alone")).toBeVisible()
  await expect(app.getByText("“Nobody will know”")).toBeVisible()
  const slips = (await kept(page)).slips
  expect(slips).toEqual([{ at: TODAY, when: "yest", where: "Late at night, alone", voice: "Nobody will know" }])
})

test("@phone going back to a saved slip and saving again keeps one slip, not two", async ({ page }) => {
  const app = await openAt(page, "slip", "slip")
  await app.locator("#slip-where").fill("At a party")
  await app.getByRole("button", { name: "See what it tells you" }).click()
  await page.getByTestId("back").last().click()
  await app.locator("#slip-where").fill("At a party with friends")
  await app.getByRole("button", { name: "See what it tells you" }).click()
  const slips = (await kept(page)).slips
  expect(slips).toHaveLength(1)
  expect(slips[0].where).toBe("At a party with friends")
})

test("@phone an earlier slip is shown when he comes back to the slip tool", async ({ page }) => {
  const app = await openAt(page, "slip", "slip", {
    slips: [{ at: "2026-12-19", when: "today", where: "After a work call", voice: "I deserve a break" }],
  })
  await expect(app.locator(".slrow")).toContainText("After a work call")
  await expect(app.locator(".slrow")).toContainText("I deserve a break")
})

test("@phone a slip saved yesterday is a red day on Your record and takes one clean day off", async ({ page }) => {
  const app = await openAt(page, "hub", "record", {
    start: "2026-12-17",
    slips: [{ at: "2026-12-20", when: "yest", where: "x", voice: "y" }],
  })
  await expect(app.locator(".hubtop .stat b").first()).toHaveText("3")
  await expect(app.locator(".strip i.s")).toHaveCount(1)
})

test("@phone with no slip, Your record counts every finished day as clean", async ({ page }) => {
  const app = await openAt(page, "hub", "record", { start: "2026-12-17" })
  await expect(app.locator(".hubtop .stat b").first()).toHaveText("4")
  await expect(app.locator(".strip i.s")).toHaveCount(0)
})

test("@phone the check-in opens on the morning promise before 5 pm", async ({ page }) => {
  const app = await openAt(page, "hub", "record", {}, 10)
  await app.getByRole("button", { name: /^Check in/ }).click()
  await expect(app.getByRole("heading", { name: "Your promise for today" })).toBeVisible()
})

test("@phone the check-in opens on the evening result after 5 pm", async ({ page }) => {
  const app = await openAt(page, "hub", "record", {}, 19)
  await app.getByRole("button", { name: /^Check in/ }).click()
  await expect(app.getByRole("heading", { name: "How did today go?" })).toBeVisible()
})

test("@phone saving the morning promise ends the check-in: no evening step straight after", async ({ page }) => {
  const app = await openAt(page, "checkin", "checkin", {}, 10)
  await app.locator("#promise").fill("Not one, even after lunch.")
  await app.getByRole("button", { name: "Medium" }).click()
  await app.getByRole("button", { name: "Save (+1 loop)" }).click()
  await expect(app.locator(".mrow").first()).toBeAttached()
  expect(await app.innerText()).not.toContain("How did today go?")
  const s = await kept(page)
  expect(s.checkin).toMatchObject({ promise: "Not one, even after lunch.", hard: 3, on: TODAY })
})

test("@phone the evening screen shows today's promise and no Just as you guessed line", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const app = await openAt(page, "checkinpm", "checkin", { checkin: { promise: "Not one today.", hard: 3, on: TODAY } }, 19)
  await app.getByRole("button", { name: "Medium" }).click()
  await expect(app.getByText("This morning you guessed: Medium.")).toBeVisible()
  await expect(app.getByText("“Not one today.”")).toBeVisible()
  expect(await app.innerText()).not.toMatch(/just as you guessed/i)
})

test("@phone a promise from yesterday is not shown as today's", async ({ page }) => {
  const app = await openAt(page, "checkinpm", "checkin", { checkin: { promise: "Old promise", hard: 5, on: "2026-12-20" } }, 19)
  expect(await app.innerText()).not.toMatch(/Old promise|This morning you guessed/)
})

test("@phone Your record shows the check-in of the day: promise made, then the result", async ({ page }) => {
  const made = await openAt(page, "hub", "record", { checkin: { promise: "x", hard: 3, on: TODAY } }, 12)
  await expect(made.getByRole("button", { name: /^Check in/ })).toContainText("Promise made")
  await page.evaluate(() => localStorage.setItem("qf4", JSON.stringify({ ...JSON.parse(localStorage.getItem("qf4")!), pm: { hard: 2, used: "no", on: "2026-12-21" } })))
  await page.reload()
  await expect(page.locator("#app").getByRole("button", { name: /^Check in/ })).toContainText("Today: no use")
})

test("after 5 pm Your record asks how today went, also when the morning promise was made", async ({ page }) => {
  const app = await openAt(page, "hub", "record", { checkin: { promise: "x", hard: 3, on: TODAY } }, 19)
  await expect(app.getByRole("button", { name: /^Check in/ })).toContainText("How did today go?")
})

const loops = (app: Locator) => app.locator(".xp .n")

test("a new visitor's Your record starts at 0 habit loops", async ({ page }) => {
  const app = await openAt(page, "hub", "record")
  await expect(loops(app)).toHaveText("0")
})

test("an older visit keeps the loops he earned, without the 28 it once started with, also after a second visit", async ({ page }) => {
  const app = await openAt(page, "hub", "record", { loops: 33 })
  await expect(loops(app)).toHaveText("5")
  await app.getByRole("button", { name: /^Craving now/ }).click()
  await page.evaluate(() => localStorage.setItem("qf4", JSON.stringify({ ...JSON.parse(localStorage.getItem("qf4")!), at: "hub", tool: "record" })))
  await page.reload()
  await expect(loops(page.locator("#app"))).toHaveText("5")
})

test("Today's lesson shows as read on Your record once he finished it", async ({ page }) => {
  const app = await openAt(page, "hub", "record")
  await expect(app.getByRole("button", { name: /^Today's lesson/ })).toContainText("2 min")
  await app.getByRole("button", { name: /^Today's lesson/ }).click()
  await page.getByTestId("next").click()
  await expect(app.locator(".mrow").first()).toBeAttached()
  await page.evaluate(() => localStorage.setItem("qf4", JSON.stringify({ ...JSON.parse(localStorage.getItem("qf4")!), at: "hub", tool: "record" })))
  await page.reload()
  await expect(page.locator("#app").getByRole("button", { name: /^Today's lesson/ })).toContainText("Read today")
})

const SCREENS: { name: string; at: string; tool: string; extra: Record<string, unknown>; hour: number }[] = [
  { name: "slip", at: "slip", tool: "slip", hour: 12, extra: { slips: [{ at: "2026-12-19", when: "today", where: "After a long work call with my boss", voice: "I deserve a break, just one" }, { at: "2026-12-20", when: "yest", where: "Late at night, alone", voice: "Just one" }] } },
  { name: "slip saved", at: "slipdone", tool: "slip", hour: 12, extra: { slip: { when: "yest", where: "Stressed after a work call", voice: "Just one will not hurt" }, wt: { slip: ["Call a quitline"] } } },
  { name: "morning check-in", at: "checkin", tool: "checkin", hour: 10, extra: {} },
  { name: "evening check-in", at: "checkinpm", tool: "checkin", hour: 19, extra: { checkin: { promise: "Not one today.", hard: 3, on: TODAY }, pm: { hard: 2, used: "yes" } } },
  { name: "Your record", at: "hub", tool: "record", hour: 19, extra: { loops: 5, start: "2026-12-15", checkin: { promise: "x", hard: 3, on: TODAY }, slips: [{ at: "2026-12-18", when: "today", where: "x", voice: "y" }] } },
  { name: "Your record before day 1", at: "hub", tool: "record", hour: 19, extra: { start: "" } },
]
for (const s of SCREENS) {
  for (const [w, h] of [[320, 568], [360, 640], [390, 844]]) {
    test(`@phone ${s.name} fits one screen on a ${w}x${h} phone`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await openAt(page, s.at, s.tool, s.extra, s.hour)
      await expect.poll(() => overflow(page)).toBeLessThanOrEqual(0)
    })
  }
}
