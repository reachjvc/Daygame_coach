/**
 * THE FEEDBACK FLAG (public/feedback.js; his picks, 25 Dec): an orange flag hanging from the top bar on every page but
 * the front page, "Give feedback" beside it for a few seconds when a tool opens, and a short form behind it.
 *
 * Automated browsers see no flag unless they set `__feedbackAnywhere` (so the other tests and the Time Log's approved
 * photos see the pages as approved); every test here sets it. The route is replaced in the tests that send, so nothing is stored; what the server keeps is
 * tests/unit/feedback/note.test.ts and tests/integration/feedbackRepo.integration.test.ts.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "./fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 320, height: 568 } })

async function openQuit(page: Page) {
  await page.route("**/api/visits", (r) => r.fulfill({ status: 204 }))
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    // automated browsers see no flag unless they ask (public/feedback.js)
    ;(window as unknown as { __feedbackAnywhere: boolean }).__feedbackAnywhere = true
  })
  await page.goto("/quit")
  await expect(page.getByTestId("phone")).toBeVisible()
}

test("the quit tool shows the flag, and a note sent from it reaches the feedback route", async ({ page }) => {
  const sent: Record<string, unknown>[] = []
  await page.route("**/api/feedback", async (r) => {
    sent.push(JSON.parse(r.request().postData() ?? "{}"))
    await r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' })
  })
  await openQuit(page)
  await page.getByRole("button", { name: "Give feedback" }).first().click()
  const form = page.getByRole("dialog", { name: "What's on your mind?" })
  await expect(form).toBeVisible()
  await form.getByRole("button", { name: "Confusing" }).click()
  await form.getByRole("textbox", { name: "Your note" }).fill("The tiles jumped")
  await form.getByRole("button", { name: "Send" }).click()
  await expect(form.getByText("Thanks, got it.")).toBeVisible()
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatchObject({ kind: "confusing", body: "The tiles jumped", path: "/quit", width: 320, height: 568 })
})

test("Send stays grey until a kind is tapped or words are typed", async ({ page }) => {
  await openQuit(page)
  await page.getByTestId("feedback-flag").click()
  const send = page.getByRole("dialog").getByRole("button", { name: "Send" })
  await expect(send).toBeDisabled()
  await page.getByRole("dialog").getByRole("button", { name: "Idea" }).click()
  await expect(send).toBeEnabled()
})

test("a refused note shows the server's reason and keeps what was typed", async ({ page }) => {
  await page.route("**/api/feedback", (r) =>
    r.fulfill({ status: 429, contentType: "application/json", body: '{"error":"Too many notes. Try again in a few minutes."}' }))
  await openQuit(page)
  await page.getByTestId("feedback-flag").click()
  const form = page.getByRole("dialog")
  await form.getByRole("textbox", { name: "Your note" }).fill("hello")
  await form.getByRole("button", { name: "Send" }).click()
  await expect(form.getByRole("alert")).toHaveText("Too many notes. Try again in a few minutes.")
  await expect(form.getByRole("textbox", { name: "Your note" })).toHaveValue("hello")
})

test("'Give feedback' shows beside the flag when the tool opens, then goes", async ({ page }) => {
  await openQuit(page)
  const line = page.locator(".fbk-call")
  await expect(line).toBeVisible()
  await expect(line).toBeHidden({ timeout: 8000 })
})

test("the flag covers nothing to tap on a small phone", async ({ page }) => {
  await openQuit(page)
  const flag = page.getByTestId("feedback-flag")
  await expect(flag).toBeVisible()
  // the flag looks again every 0.4 s while the screen draws in, so this waits for it to settle
  await expect.poll(() => flag.evaluate((f) => {
    const r = f.getBoundingClientRect()
    const hits: string[] = []
    for (let x = r.left + 2; x < r.right; x += 6) for (let y = r.top + 2; y < r.bottom; y += 6) {
      const under = document.elementsFromPoint(x, y).find((e) => !f.contains(e))
      const tap = under?.closest("a[href],button,input,select,textarea,[role=button]")
      if (tap) hits.push(tap.textContent?.trim() || tap.tagName)
    }
    return hits
  })).toEqual([])
})

test("a page of the rest of the site has the flag too", async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { __feedbackAnywhere: boolean }).__feedbackAnywhere = true })
  await page.goto("/privacy")
  await expect(page.getByTestId("feedback-flag")).toBeVisible()
})

test("the front page has no flag", async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { __feedbackAnywhere: boolean }).__feedbackAnywhere = true })
  await page.goto("/")
  await page.waitForFunction(() => "Feedback" in window)
  await expect(page.getByTestId("feedback-flag")).toBeHidden()
})
