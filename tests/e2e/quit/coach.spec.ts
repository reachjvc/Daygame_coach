/**
 * "TALK TO A COACH" ON /quit (his note, 21 Dec: "lets also make the talk to a coach page, and the necessary stuff to
 * begin earning money").
 *
 * Hidden until he says go: the page shows it only when opened with `?coach=1` (kept for the tab). Six short screens,
 * each fits a 320 x 568 phone with no scrolling. The one next step is a free 15-minute call, from a free account only
 * (its confirmed email is where the call is booked): name, his 18+ tick, what he quits, one line why and a box he ticks
 * himself. The server route is replaced here (signed in or not, as each test says), so nothing is stored.
 * The price and the guarantee come from src/quit/data/offer.json.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "../fixtures/test"
import offer from "../../../src/quit/data/offer.json"

test.use({ storageState: SIGNED_OUT, viewport: { width: 320, height: 568 } })

type Sent = { name: string; quitting: string; why: string; adult: boolean; consent: string; hp: string }

/**
 * Open the map as a user, with the coach flag on or off. `sent` collects what the page posts to the coach route.
 * `account`: the email the route says is signed in (null: nobody).
 */
async function openMap(page: Page, add: string, flag: boolean, reply: { status: number } = { status: 200 }, account: string | null = "alex@example.com") {
  const sent: Sent[] = []
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.route("**/api/quit/coach", async (r) => {
    if (r.request().method() === "GET") {
      await r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ email: account }) })
      return
    }
    sent.push(JSON.parse(r.request().postData() ?? "{}"))
    await r.fulfill({ status: reply.status, contentType: "application/json", body: reply.status === 200 ? '{"sent":true}' : "{}" })
  })
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.goto("/quit")
  await page.evaluate((add) => localStorage.setItem("qf4", JSON.stringify({ add, prods: [], at: "menu", amtDone: true })), add)
  await page.goto(flag ? "/quit?coach=1" : "/quit")
  await expect(page.locator("#app .mrow").first()).toBeAttached()
  return sent
}

const rowNames = (page: Page) => page.locator("#app .mrow b").allTextContents()
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
const openCoach = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLButtonElement>('#app .mrow[data-tool="coach"]')!.click()
  })
const next = (page: Page) => page.getByTestId("next").click()

async function fillContact(page: Page, name = "Alex Test") {
  await page.getByTestId("coach-name").fill(name)
  await page.getByTestId("coach-adult").check()
}

test("the coach is not on the menu and cannot be opened without the flag", async ({ page }) => {
  await openMap(page, "nicotine", false)
  expect(await rowNames(page)).not.toContain("Talk to a coach")
  await expect(page.locator('#app .mrow[data-tool="coach"]')).toHaveCount(0)
})

test("with ?coach=1 the coach is the last row of Get help, open, and stays on after a reload", async ({ page }) => {
  await openMap(page, "nicotine", true)
  const names = await rowNames(page)
  expect(names).toContain("Talk to a coach")
  await expect(page.locator('#app .mrow[data-tool="coach"]')).toBeEnabled()
  await page.reload()
  await expect(page.locator('#app .mrow[data-tool="coach"]')).toBeAttached()
})

test("?coach=0 turns it off again", async ({ page }) => {
  await openMap(page, "nicotine", true)
  await page.goto("/quit?coach=0")
  await expect(page.locator("#app .mrow").first()).toBeAttached()
  expect(await rowNames(page)).not.toContain("Talk to a coach")
})

const SCREENS = ["coach", "coachget", "coachhow", "coachfaq", "coachapply", "coachabout"]

for (const size of [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
]) {
  test(`@phone every coach screen fits a ${size.width} x ${size.height} phone with no scrolling`, async ({ page }) => {
    await page.setViewportSize(size)
    await openMap(page, "nicotine", true)
    await openCoach(page)
    for (let i = 0; i < SCREENS.length; i++) {
      await expect(page.locator("#app .scr")).toBeVisible()
      expect(await overflow(page), `screen ${i + 1} of ${SCREENS.length}`).toBeLessThanOrEqual(0)
      if (i === 3) {
        // every answer open in turn
        for (let q = 0; q < 5; q++) {
          await page.locator(".ch-q").nth(q).click()
          expect(await overflow(page), `with answer ${q + 1} open`).toBeLessThanOrEqual(0)
          await page.locator(".ch-q").first().click()
        }
      }
      if (i === 4) await fillContact(page)
      if (i < SCREENS.length - 1) await next(page)
    }
  })
}

test("the price and the guarantee on the screens are the ones in offer.json", async ({ page }) => {
  await openMap(page, "nicotine", true)
  await openCoach(page)
  await next(page)
  await expect(page.locator("#app .scr")).toContainText(`$${offer.coachingPriceUsd}`)
  await expect(page.locator("#app .scr")).toContainText(`for ${offer.days} days`)
  await next(page)
  await expect(page.locator("#app .scr")).toContainText(offer.guaranteeLine)
})

test("the guarantee names what this person quits, not nicotine, when he quits something else", async ({ page }) => {
  await openMap(page, "weed", true)
  await openCoach(page)
  await next(page)
  await next(page)
  const text = await page.locator("#app .scr").innerText()
  expect(text).toContain("free of weed")
  expect(text).not.toContain("nicotine")
})

test("the name screen needs his own 18+ tick, which starts empty, and shows the account's email", async ({ page }) => {
  await openMap(page, "nicotine", true)
  await openCoach(page)
  for (let i = 0; i < 4; i++) await next(page)
  await expect(page.locator("#app .scr")).toContainText("alex@example.com")
  await expect(page.getByTestId("coach-adult")).not.toBeChecked()
  await page.getByTestId("coach-name").fill("Alex")
  await expect(page.getByTestId("next")).toBeDisabled()
  await page.getByTestId("coach-adult").check()
  await expect(page.getByTestId("next")).toBeEnabled()
})

test("signed out, the name screen offers a free account or log in, and cannot go on", async ({ page }) => {
  await openMap(page, "nicotine", true, { status: 200 }, null)
  await openCoach(page)
  for (let i = 0; i < 4; i++) await next(page)
  await expect(page.getByTestId("coach-signup")).toBeVisible()
  await expect(page.getByTestId("coach-login")).toHaveAttribute("href", /\/auth\/login\?next=/)
  await expect(page.getByTestId("coach-name")).toHaveCount(0)
  await expect(page.getByTestId("next")).toHaveCount(0)
  expect(await overflow(page)).toBeLessThanOrEqual(0)
})

test("signed out, 'Sign up free' opens the sign-up form", async ({ page }) => {
  await openMap(page, "nicotine", true, { status: 200 }, null)
  await openCoach(page)
  for (let i = 0; i < 4; i++) await next(page)
  await page.getByTestId("coach-signup").click()
  await expect(page.getByTestId("save-sheet")).toBeVisible()
  await expect(page.locator("#qs-email")).toBeVisible()
})

test("the application cannot be sent until the box is ticked, and the box starts empty", async ({ page }) => {
  await openMap(page, "nicotine", true)
  await openCoach(page)
  for (let i = 0; i < 4; i++) await next(page)
  await fillContact(page)
  await next(page)
  await expect(page.getByTestId("coach-agree")).not.toBeChecked()
  await page.getByTestId("coach-why").fill("I keep saying tomorrow.")
  await expect(page.getByTestId("coach-send")).toBeDisabled()
  await page.getByTestId("coach-agree").check()
  await expect(page.getByTestId("coach-send")).toBeEnabled()
})

test("a sent application carries what he typed, his 18+ tick, the ticked wording's id, and ends on a thank-you", async ({ page }) => {
  const sent = await openMap(page, "alcohol", true, { status: 200 }, "sam@example.com")
  await openCoach(page)
  for (let i = 0; i < 4; i++) await next(page)
  await fillContact(page, "Sam Rivers")
  await next(page)
  await expect(page.getByTestId("coach-quit")).toHaveValue("alcohol")
  await page.getByTestId("coach-why").fill("Mornings are the worst.")
  await page.getByTestId("coach-agree").check()
  await page.getByTestId("coach-send").click()
  await expect(page.getByTestId("coach-done")).toBeVisible()
  await expect(page.locator("#app .scr")).toContainText("Got it, Sam")
  await expect(page.locator("#app .scr")).toContainText("sam@example.com")
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  expect(sent).toEqual([
    { name: "Sam Rivers", quitting: "alcohol", why: "Mornings are the worst.", adult: true, consent: "coach-v1", hp: "" },
  ])
})

test("a failed send says so, keeps what he typed, and lets him try again", async ({ page }) => {
  await openMap(page, "nicotine", true, { status: 503 })
  await openCoach(page)
  for (let i = 0; i < 4; i++) await next(page)
  await fillContact(page)
  await next(page)
  await page.getByTestId("coach-why").fill("Because.")
  await page.getByTestId("coach-agree").check()
  await page.getByTestId("coach-send").click()
  await expect(page.getByRole("alert")).toContainText("did not go through")
  await expect(page.getByTestId("coach-why")).toHaveValue("Because.")
  await expect(page.getByTestId("coach-send")).toBeEnabled()
})

test("what he types is never kept in the page's saved answers", async ({ page }) => {
  await openMap(page, "nicotine", true)
  await openCoach(page)
  for (let i = 0; i < 4; i++) await next(page)
  await fillContact(page, "Private Person")
  await next(page)
  await page.getByTestId("coach-why").fill("a very private reason")
  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))
  expect(kept).not.toContain("a very private reason")
  expect(kept).not.toContain("Private Person")
})

test("the FAQ opens one answer at a time and says it is not medical help", async ({ page }) => {
  await openMap(page, "nicotine", true)
  await openCoach(page)
  for (let i = 0; i < 3; i++) await next(page)
  await page.getByRole("button", { name: /medical help/i }).click()
  await expect(page.locator(".ch-a")).toHaveCount(1)
  await expect(page.locator(".ch-a")).toContainText("No. It is coaching")
  // the open question closes with a tap on itself, and the list comes back
  await page.getByRole("button", { name: /medical help/i }).click()
  await expect(page.locator(".ch-a")).toHaveCount(0)
  await page.getByRole("button", { name: /free tools first/i }).click()
  await expect(page.locator(".ch-a")).toHaveCount(1)
  await expect(page.locator(".ch-a")).not.toContainText("No. It is coaching")
})
