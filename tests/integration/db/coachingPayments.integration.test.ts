/**
 * COACHING PAYMENTS (20261225180000_coaching_payments.sql), through the functions the site uses. What matters: no
 * browser can mark himself paid, one application has one payment per Stripe mode, repeats from Stripe change nothing,
 * and the record outlives the account. Runs on the TEST backend only.
 */
import { randomUUID } from "node:crypto"
import { afterAll, describe, expect, test, vi } from "vitest"
import { getClient } from "../setup"
import { admin, newUser } from "@/tests/db/harness"
import { COACH_WORDING, COACH_WORDING_ID } from "@/src/quit/coachApply"

vi.mock("@/src/db/supabase", async (importOriginal) => (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal()))

import { acceptedApplication, setCoachingStatus } from "@/src/db/coachingApplicationsRepo"
import { markPaid, markRefunded, paymentForApplication, savePendingPayment } from "@/src/db/coachingPaymentsRepo"

const EMAIL = "coachpay-test@example.com"

afterAll(async () => {
  const db = await getClient()
  try {
    await db.query(`DELETE FROM public.coaching_payments WHERE stripe_session_id LIKE 'cs_coachpay_%'`)
    await db.query(`DELETE FROM public.coaching_applications WHERE email = $1`, [EMAIL])
  } finally {
    await db.end()
  }
})

async function application(status = "accepted") {
  const user = await newUser("coach-payer")
  const { data, error } = await admin()
    .from("coaching_applications")
    .insert({ user_id: user.id, name: "Test Man", email: EMAIL, is_adult: true, quitting: "weed", why: "Now.", consent_wording_id: COACH_WORDING_ID, consent_wording: COACH_WORDING, status })
    .select("id")
    .single()
  if (error) throw error
  return { user, id: data.id as string }
}
const pending = (a: { user: { id: string }; id: string }, over = {}) => ({
  application_id: a.id,
  user_id: a.user.id,
  livemode: false,
  attempt: 1,
  stripe_session_id: `cs_coachpay_${randomUUID()}`,
  amount_cents: 50000,
  currency: "usd",
  charity: null,
  terms_id: "coaching-terms-v1",
  ...over,
})
const paid = () => ({ paymentIntentId: `pi_coachpay_${randomUUID()}`, amountCents: 50000, currency: "usd" })

describe("coaching payments", () => {
  test("a signed-in browser can neither read nor write one", async () => {
    const a = await application()
    expect((await a.user.client.from("coaching_payments").select("id").limit(1)).error).not.toBeNull()
    expect((await a.user.client.from("coaching_payments").insert(pending(a))).error).not.toBeNull()
  })

  test("only an accepted application can be paid for", async () => {
    const a = await application("called")
    expect(await acceptedApplication(a.user.id)).toBeNull()
    await setCoachingStatus(a.id, "accepted")
    expect((await acceptedApplication(a.user.id))?.id).toBe(a.id)
  })

  test("one page per application, but a test payment never blocks or counts as a real one", async () => {
    const a = await application()
    expect(await savePendingPayment(pending(a), null)).toBe(true)
    expect(await savePendingPayment(pending(a), null)).toBe(false)
    expect(await paymentForApplication(a.id, true)).toBeNull()
    expect(await savePendingPayment(pending(a, { livemode: true }), null)).toBe(true)
  })

  test("paid stays paid: a repeat changes nothing and a new page cannot replace it", async () => {
    const a = await application()
    const p = pending(a)
    await savePendingPayment(p, null)
    const before = (await paymentForApplication(a.id, false))!
    const first = paid()
    expect(await markPaid(p.stripe_session_id, first)).toBe(true)
    const once = await paymentForApplication(a.id, false)
    expect(await markPaid(p.stripe_session_id, paid())).toBe(true)
    expect(await paymentForApplication(a.id, false)).toEqual(once)
    expect(once).toMatchObject({ status: "paid", stripe_payment_intent_id: first.paymentIntentId })
    expect(await savePendingPayment(pending(a, { attempt: 2 }), before)).toBe(false)
  })

  test("a page nobody knows is not paid", async () => {
    expect(await markPaid("cs_coachpay_unknown", paid())).toBe(false)
  })

  test("money sent back only grows, whatever order Stripe tells it in", async () => {
    const a = await application()
    const p = pending(a)
    const how = paid()
    await savePendingPayment(p, null)
    await markPaid(p.stripe_session_id, how)
    expect(await markRefunded(how.paymentIntentId, 30000)).toBe(true)
    expect(await markRefunded(how.paymentIntentId, 10000)).toBe(true)
    expect((await paymentForApplication(a.id, false))!.refunded_cents).toBe(30000)
  })

  test("deleting the account keeps the payment, without the person", async () => {
    const a = await application()
    const p = pending(a)
    await savePendingPayment(p, null)
    await markPaid(p.stripe_session_id, paid())
    const gone = await admin().auth.admin.deleteUser(a.user.id)
    expect(gone.error).toBeNull()
    const { data } = await admin().from("coaching_payments").select("user_id, application_id, amount_cents").eq("stripe_session_id", p.stripe_session_id).single()
    expect(data).toEqual({ user_id: null, application_id: null, amount_cents: 50000 })
  })
})
