/**
 * THE VISITOR COUNT ON /quit (src/quit/page/js/09-count.js): the page tells /api/visits which screen is shown.
 *
 * On the test servers the page counts only when told to (`__countAnywhere`), and the route here is caught, so nothing
 * is stored anywhere. What this proves: the first screen goes out as a step, under a random visit id.
 */
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

test("opening the quit tool sends its first screen to the visitor count", async ({ page }) => {
  const sent: { id: string; kind: string; steps: unknown[][] }[] = []
  await page.route("**/api/visits", async (r) => {
    sent.push(JSON.parse(r.request().postData() ?? "{}"))
    await r.fulfill({ status: 204 })
  })
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __countAnywhere: boolean }).__countAnywhere = true
  })
  await page.goto("/quit")
  await expect(page.getByTestId("phone")).toBeVisible()
  // The page sends when it is left, as a real visitor's tab would.
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")))
  await expect.poll(() => sent.flatMap((b) => b.steps).some((s) => s[1] === "s" && s[3] === "pick")).toBe(true)
  expect(sent[0]).toMatchObject({ kind: "quit", id: expect.stringMatching(/^[0-9a-f-]{36}$/) })
})
