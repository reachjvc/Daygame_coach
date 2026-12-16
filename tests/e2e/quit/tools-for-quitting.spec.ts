/**
 * TOOLS FOR QUITTING: ONE PAGE, AND EVERY OLD QUIT ADDRESS LANDS ON IT.
 *
 * His asks, 2026-12-16: the quit flow is called "Tools for quitting", and "the
 * old tools should not work" (they live on only in an archive page, see
 * Plans/quit-finish.md). `/quit/nicotine` serves `public/quit-tool.html`
 * (next.config.mjs rewrites); the old menu, the 13 tools, the lab, the
 * coaching page and the other addictions' pages redirect there.
 * Signed out, phone width. Read-only.
 */
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

const NEW = /\/quit\/nicotine(\?|$)/

test("@phone /quit/nicotine opens Tools for quitting", async ({ page }) => {
  const res = await page.goto("/quit/nicotine")
  expect(res?.status()).toBe(200)
  await expect(page).toHaveTitle(/^Tools for quitting/)
})

const OLD = [
  "/quit",
  "/quit/nicotine?preview=1",
  "/quit/nicotine/beliefs",
  "/quit/nicotine/date?preview=1",
  "/quit/lab",
  "/quit/lab/sos/a",
  "/quit/coaching",
  "/quit/weed",
  "/quit/porn/sos",
]

for (const old of OLD) {
  test(`@phone old address ${old} lands on Tools for quitting`, async ({ page }) => {
    await page.goto(old)
    await expect(page).toHaveURL(NEW)
    await expect(page).toHaveTitle(/^Tools for quitting/)
  })
}
