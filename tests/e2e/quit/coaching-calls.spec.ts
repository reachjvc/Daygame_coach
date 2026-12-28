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

/**
 * Accepted and paid: the row Stripe's message leaves behind. One real and one test payment, because a server with a test
 * key counts only test payments and any other server only real ones.
 */
async function pay(userId: string) {
  const db = stackAdmin()
  const { data, error } = await db.from("coaching_applications").update({ status: "accepted" }).eq("user_id", userId).select("id").single()
  if (error) throw error
  const paid = await db.from("coaching_payments").insert(
    [true, false].map((livemode) => ({
      application_id: data.id, user_id: userId, livemode, attempt: 1, stripe_session_id: `cs_coachcalls_e2e_${livemode}_${data.id}`, stripe_payment_intent_id: `pi_coachcalls_e2e_${livemode}_${data.id}`,
      amount_cents: 50000, currency: "usd", terms_id: "coaching-terms-v1", status: "paid", paid_at: new Date().toISOString(),
    })),
  )
  if (paid.error) throw paid.error
  return data.id as string
}

test("@phone he books all four paid calls ahead, each from its own week, on one small phone screen", async ({ page, account }, info) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await apply(account.id)
  const application = await pay(account.id)
  try {
    await page.goto("/coaching/call")
    const tabs = page.getByTestId("call-seat")
    await expect(tabs.nth(1), "week 2 waits for the first call").toBeDisabled()
    for (const title of ["Book your first call", "Book your week 2 call", "Book your week 3 call", "Book your week 4 call"]) {
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
      // The first call takes this worker's own day, so the later weeks open on days of its own too. Midday: the test above takes the ends.
      await page.locator('[data-testid="call-day"]:enabled').nth(title.includes("first") ? info.parallelIndex % 6 : 0).click()
      await page.getByTestId("call-time").nth(6).click()
      expect(await overflow(page), title).toBeLessThanOrEqual(0)
      await page.getByTestId("call-confirm").click()
      await expect(page.getByTestId("call-booked")).toBeVisible()
      expect(await overflow(page), `${title}: booked`).toBeLessThanOrEqual(0)
      if (!title.includes("week 4")) await page.getByTestId("call-book-next").click()
    }
    await expect(page.getByTestId("call-book-next")).toHaveCount(0)
    await tabs.nth(1).click()
    await page.getByTestId("call-cancel").click()
    await page.getByTestId("call-cancel-yes").click()
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Book your week 2 call")
    await expect(tabs.nth(2)).toHaveAttribute("data-state", "booked")
  } finally {
    await stackAdmin().from("coaching_payments").delete().eq("application_id", application)
    await stackAdmin().from("coaching_applications").delete().eq("user_id", account.id)
  }
})
