/**
 * THE ONLY FILE THAT READS OR WRITES `coaching_payments` (supabase/migrations/20261225180000_coaching_payments.sql).
 *
 * Service role, because the table has no client rights: "paid" is written only from what Stripe itself said
 * (src/coaching/paymentService.ts), never from what a browser sent.
 */
import { readAllRows } from "./paging"
import { createAdminSupabaseClient } from "./supabase"

export interface CoachingPayment {
  id: string
  application_id: string | null
  user_id: string | null
  livemode: boolean
  attempt: number
  stripe_session_id: string
  stripe_payment_intent_id: string | null
  amount_cents: number
  currency: string
  refunded_cents: number
  status: "pending" | "paid"
  charity: string | null
  terms_id: string
  terms_accepted_at: string
  paid_at: string | null
}

const COLUMNS =
  "id, application_id, user_id, livemode, attempt, stripe_session_id, stripe_payment_intent_id, amount_cents, currency, refunded_cents, status, charity, terms_id, terms_accepted_at, paid_at"

export async function paymentForApplication(applicationId: string, livemode: boolean): Promise<CoachingPayment | null> {
  const { data, error } = await createAdminSupabaseClient()
    .from("coaching_payments")
    .select(COLUMNS)
    .eq("application_id", applicationId)
    .eq("livemode", livemode)
    .maybeSingle()
  if (error) throw new Error(`coaching payment read failed: ${error.code ?? "unknown"}`)
  return data as CoachingPayment | null
}

export type NewCoachingPayment = Pick<
  CoachingPayment,
  "user_id" | "livemode" | "attempt" | "stripe_session_id" | "amount_cents" | "currency" | "charity" | "terms_id"
> & { application_id: string }

/**
 * Remember the Stripe page an application is being paid on, before its address is handed out. Replaces a lapsed one,
 * never a paid one. False when another tap got there first: then this page's address must not be used.
 */
export async function savePendingPayment(p: NewCoachingPayment, replaces: CoachingPayment | null): Promise<boolean> {
  const table = createAdminSupabaseClient().from("coaching_payments")
  const row = { ...p, terms_accepted_at: new Date().toISOString() }
  if (!replaces) {
    const { error } = await table.insert(row)
    if (!error) return true
    if (error.code === "23505") return false
    throw new Error(`coaching payment save failed: ${error.code ?? "unknown"}`)
  }
  const { data, error } = await table
    .update(row)
    .eq("id", replaces.id)
    .eq("status", "pending")
    .eq("stripe_session_id", replaces.stripe_session_id)
    .select("id")
  if (error) throw new Error(`coaching payment save failed: ${error.code ?? "unknown"}`)
  return data.length === 1
}

/** Stripe says this page was paid. Safe to repeat: the first time stands. False when no row knows the page. */
export async function markPaid(sessionId: string, paid: { paymentIntentId: string | null; amountCents: number; currency: string }): Promise<boolean> {
  const db = createAdminSupabaseClient()
  const { data, error } = await db
    .from("coaching_payments")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      stripe_payment_intent_id: paid.paymentIntentId,
      amount_cents: paid.amountCents,
      currency: paid.currency,
    })
    .eq("stripe_session_id", sessionId)
    .eq("status", "pending")
    .select("id")
  if (error) throw new Error(`coaching payment mark paid failed: ${error.code ?? "unknown"}`)
  if (data.length > 0) return true
  const known = await db.from("coaching_payments").select("id").eq("stripe_session_id", sessionId).maybeSingle()
  if (known.error) throw new Error(`coaching payment read failed: ${known.error.code ?? "unknown"}`)
  return known.data !== null
}

/**
 * Stripe says this much has gone back in total. Events can arrive late or twice, so the number only grows.
 * False when no paid row knows the payment yet.
 */
export async function markRefunded(paymentIntentId: string, refundedCents: number): Promise<boolean> {
  const db = createAdminSupabaseClient()
  const { error } = await db
    .from("coaching_payments")
    .update({ refunded_cents: refundedCents })
    .eq("stripe_payment_intent_id", paymentIntentId)
    .lt("refunded_cents", refundedCents)
  if (error) throw new Error(`coaching payment refund failed: ${error.code ?? "unknown"}`)
  const known = await db.from("coaching_payments").select("id").eq("stripe_payment_intent_id", paymentIntentId).maybeSingle()
  if (known.error) throw new Error(`coaching payment read failed: ${known.error.code ?? "unknown"}`)
  return known.data !== null
}

/** Every payment made, for the owner's page. */
export async function listPaidPayments(): Promise<CoachingPayment[]> {
  const db = createAdminSupabaseClient()
  return readAllRows<CoachingPayment>("coaching_payments", (from, to) =>
    db.from("coaching_payments").select(COLUMNS).eq("status", "paid").order("paid_at", { ascending: false }).order("id").range(from, to),
  )
}
