/**
 * /coaching/call: a man who applied picks a time for his free call, moves it and cancels it, for real, on the test
 * database. The rules and the owner's side: tests/unit/coaching and tests/integration/db/coachingCalls.
 */
import type { Page } from "@playwright/test"
import { COACH_WORDING, COACH_WORDING_ID } from "@/src/quit/coachApply"
import { test, expect } from "../fixtures/test"
import { stackAdmin } from "../fixtures/stack"

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)

async function apply(userId: string) {
  const db = stackAdmin()
  const link = await db.from("coaching_settings").upsert({ only_row: true, meet_link: "https://meet.google.com/abc-defg-hij" })
  if (link.error) throw link.error
  const gone = await db.from("coaching_applications").delete().eq("user_id", userId)
  if (gone.error) throw gone.error
  const { error } = await db.from("coaching_applications").insert({
    user_id: userId, name: "Sam Rivers", email: "coach-e2e@example.com", quitting: "weed", why: "Now.", is_adult: true, consent_wording_id: COACH_WORDING_ID, consent_wording: COACH_WORDING,
    // Dated yesterday: the table takes 30 applications an hour, shared by every test.
    created_at: new Date(Date.now() - 86_400_000).toISOString(),
  })
  if (error) throw error
}

/** There is one coach, so runs side by side share his calendar: each worker takes a day of its own. */
async function pick(page: Page, day: number) {
  await page.locator('[data-testid="call-day"]:enabled').nth(day).click()
  await page.getByTestId("call-time").last().click()
  await page.getByTestId("call-confirm").click()
}

test("@phone he books his free call, moves it and cancels it, each on one small phone screen", async ({ page, account }, info) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await apply(account.id)
  try {
    const mine = info.parallelIndex % 6
    await page.goto("/coaching/call")
    await expect(page.getByTestId("call-picker")).toContainText("Free 15-minute video call")
    await pick(page, mine)
    await expect(page.getByTestId("call-booked")).toBeVisible()
    await expect(page.getByRole("link", { name: "Join the call" })).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij")
    expect(await overflow(page), "booked").toBeLessThanOrEqual(0)
    const before = await page.getByTestId("call-when").innerText()

    await page.getByTestId("call-move").click()
    await page.locator('[data-testid="call-day"]:enabled').nth(mine + 6).click()
    await page.getByTestId("call-time").first().click()
    expect(await overflow(page), "a day open, a time picked").toBeLessThanOrEqual(0)
    await page.getByTestId("call-confirm").click()
    await expect(page.getByTestId("call-when")).not.toHaveText(before)
    const after = await page.getByTestId("call-when").innerText()
    await page.reload()
    await expect(page.getByTestId("call-when")).toHaveText(after)

    await page.getByTestId("call-cancel").click()
    await page.getByTestId("call-cancel-yes").click()
    await expect(page.getByTestId("call-picker")).toBeVisible()
  } finally {
    await stackAdmin().from("coaching_applications").delete().eq("user_id", account.id)
  }
})
