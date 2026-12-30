/**
 * WHICH COUNTRY'S PRICES THE QUIT PAGE SHOWS (source: `Loc` in src/quit/page/js/40-cost4-loc.js).
 *
 * His finds and asks: in Denmark, with a phone set to English (UK), the vape cost showed in pounds (22 Dec); "the
 * default should be USD or EUR, but should preferably show it in the country of the user"; and "a country box, so they
 * can choose it and the input changes". Order: a pick by hand, then the country of the connection
 * (app/api/quit/country/route.ts, played here), then the clock's time zone. Never the language.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, locale: "en-GB", timezoneId: "Europe/Copenhagen", viewport: { width: 360, height: 640 } })

/** The page as a visitor whose connection the server places in `country` (null: it cannot tell). */
async function openFrom(page: Page, country: string | null, answers?: Record<string, unknown>) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.route("**/api/quit/country", (r) => r.fulfill({ json: { country } }))
  page.on("requestfinished", (r) => {
    if (r.url().endsWith("/api/quit/country")) asked.set(page, (asked.get(page) ?? 0) + 1)
  })
  await page.addInitScript(() => sessionStorage.setItem("quit-offer", "1"))
  await page.goto("/quit")
  if (answers) {
    await page.evaluate((a) => localStorage.setItem("qf4", JSON.stringify(a)), answers)
    await page.reload()
  }
}

/** How often each page has had its country answer. */
const asked = new WeakMap<Page, number>()

const currency = (page: Page) => page.evaluate(() => (window as unknown as { Loc: { cur: () => string } }).Loc.cur())

test("@phone an English (UK) phone in Denmark gets Danish kroner", async ({ page }) => {
  await openFrom(page, null)
  await expect.poll(() => currency(page)).toBe("DKK")
})

test("@phone an old guess from the language is made again", async ({ page }) => {
  await openFrom(page, null)
  await page.evaluate(() => localStorage.setItem("qfloc", JSON.stringify({ country: "GB", units: "metric", guessed: true })))
  await page.reload()
  await expect.poll(() => currency(page)).toBe("DKK")
})

test("@phone the country of the connection beats the clock", async ({ page }) => {
  await openFrom(page, "SE")
  await expect.poll(() => currency(page)).toBe("SEK")
})

test("@phone a connection country we have no prices for keeps the clock's guess", async ({ page }) => {
  await openFrom(page, "NO")
  await expect.poll(() => asked.get(page) ?? 0).toBeGreaterThan(0)
  await expect.poll(() => currency(page)).toBe("DKK")
})

test("@phone a country picked by hand stays, whatever the connection says", async ({ page }) => {
  await openFrom(page, "SE")
  await page.evaluate(() => localStorage.setItem("qfloc", JSON.stringify({ country: "FR", units: "metric", guessed: false })))
  await page.reload()
  await expect.poll(() => currency(page)).toBe("EUR")
})

test("@phone on the spend screen, a new country changes the currency and the example amount, not a typed one", async ({ page }) => {
  await openFrom(page, null, { add: "nicotine", prods: ["vape", "cigarettes"], rv: 2, at: "amount" })
  const app = page.locator("#app")
  await expect(app.getByRole("heading", { name: "What do you spend on it?" })).toBeVisible()
  const vape = app.getByLabel("What you spend on disposable vapes")
  const before = await vape.inputValue()
  await app.getByLabel("What you spend on cigarettes").fill("999")
  await app.getByLabel("Prices in").selectOption("US")
  await expect.poll(() => currency(page)).toBe("USD")
  await expect(app.getByLabel("What you spend on disposable vapes")).not.toHaveValue(before)
  await expect(app.getByLabel("What you spend on cigarettes")).toHaveValue("999")
})
