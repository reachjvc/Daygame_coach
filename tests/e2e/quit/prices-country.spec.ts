/**
 * WHICH COUNTRY'S PRICES THE QUIT PAGE GUESSES (source: `Loc` in src/quit/page/js/40-cost4-loc.js).
 *
 * His find (22 Dec): in Denmark, with a phone set to English (UK), the vape cost showed in pounds. The clock's time
 * zone says where the phone is; the language only says how its owner reads. So the zone decides.
 */
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, locale: "en-GB", timezoneId: "Europe/Copenhagen" })

test("@phone an English (UK) phone in Denmark gets Danish kroner", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  expect(await page.evaluate(() => (window as unknown as { Loc: { cur: () => string } }).Loc.cur())).toBe("DKK")
})

test("@phone an old guess from the language is made again from the zone", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await page.evaluate(() => localStorage.setItem("qfloc", JSON.stringify({ country: "GB", units: "metric", guessed: true })))
  await page.reload()
  expect(await page.evaluate(() => (window as unknown as { Loc: { cur: () => string } }).Loc.cur())).toBe("DKK")
})
