import "server-only"
import type Stripe from "stripe"

import type { StoredCoachingApplication } from "@/src/db/coachingApplicationsRepo"
import { markPaid, markRefunded, paymentForApplication, savePendingPayment, type CoachingPayment } from "@/src/db/coachingPaymentsRepo"
import { getOffer } from "@/src/quit/offer"
import { getStripe } from "@/src/settings/stripe"
import { ROUTES } from "@/src/shared/routes"

import type { StripeMode } from "./readiness"
import { TERMS_ID } from "./terms"

/**
 * PAYING FOR COACHING, once, on Stripe's own page (Checkout).
 *
 * The price is read here on the server, never from the browser. One application has one open Stripe page at a time:
 * a second tap or tab gets the same page back, so nobody can pay twice. What Stripe is told: the email, the price and
 * "30 days of one-to-one coaching", never what he quits.
 */
const KIND = "coaching"
const CURRENCY = "usd"

type Payer = Pick<StoredCoachingApplication, "id" | "email"> & { userId: string; charity: string | null }

export type PayState = "unpaid" | "processing" | "paid" | "refunded"

const isMissing = (e: unknown) => (e as { code?: string } | null)?.code === "resource_missing"

async function readSession(id: string): Promise<Stripe.Checkout.Session | null> {
  try {
    return await getStripe().checkout.sessions.retrieve(id)
  } catch (e) {
    // Another Stripe account's key was put in since: that page is gone for us.
    if (isMissing(e)) return null
    throw e
  }
}

const settled = (s: Stripe.Checkout.Session) => s.payment_status === "paid"

/** Write down a page Stripe says is paid. */
async function recordSession(s: Stripe.Checkout.Session): Promise<boolean> {
  if (s.amount_total === null || !s.currency) throw new Error("coaching payment: a paid page without an amount")
  return markPaid(s.id, {
    paymentIntentId: typeof s.payment_intent === "string" ? s.payment_intent : (s.payment_intent?.id ?? null),
    amountCents: s.amount_total,
    currency: s.currency,
  })
}

const paidState = (p: CoachingPayment): PayState => (p.refunded_cents >= p.amount_cents ? "refunded" : "paid")

/** Where this application stands. Asks Stripe itself while a page is open, so it is right even before the webhook. */
export async function payState(applicationId: string, mode: StripeMode): Promise<PayState> {
  const payment = await paymentForApplication(applicationId, mode === "live")
  if (!payment) return "unpaid"
  if (payment.status === "paid") return paidState(payment)
  const session = await readSession(payment.stripe_session_id)
  if (session && settled(session)) {
    await recordSession(session)
    return "paid"
  }
  return session?.status === "complete" ? "processing" : "unpaid"
}

/** The Stripe page to send him to, or null when there is nothing left to pay. */
export async function startPayment(payer: Payer, mode: StripeMode, origin: string): Promise<string | null> {
  const offer = getOffer()
  const amount = Math.round(offer.coachingPriceUsd * 100)
  const livemode = mode === "live"
  const stripe = getStripe()

  const before = await paymentForApplication(payer.id, livemode)
  if (before) {
    if (before.status === "paid") return null
    const open = await readSession(before.stripe_session_id)
    if (open?.status === "complete") {
      if (settled(open)) await recordSession(open)
      return null
    }
    if (open?.status === "open") {
      if (open.url && open.amount_total === amount && before.terms_id === TERMS_ID && before.charity === payer.charity) return open.url
      // The price, the terms or his charity changed since: close the old page, so it can never be paid as well.
      await stripe.checkout.sessions.expire(open.id)
    }
  }

  const attempt = (before?.attempt ?? 0) + 1
  const metadata = { kind: KIND, application_id: payer.id, ...(payer.charity ? { charity: payer.charity } : {}) }
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      submit_type: "pay",
      // Cards only (Apple Pay and Google Pay are cards too): a slow bank payment that fails later would leave him stuck.
      payment_method_types: ["card"],
      line_items: [
        {
          quantity: 1,
          price_data: { currency: CURRENCY, unit_amount: amount, product_data: { name: `${offer.days} days of one-to-one coaching` } },
        },
      ],
      customer_email: payer.email,
      client_reference_id: payer.id,
      metadata,
      payment_intent_data: { metadata, receipt_email: payer.email },
      success_url: `${origin}${ROUTES.coaching}`,
      cancel_url: `${origin}${ROUTES.coaching}`,
    },
    // Two taps at once make one page: Stripe answers the second with the first one's.
    { idempotencyKey: `coaching-${payer.id}-${attempt}-${amount}-${offer.days}-${TERMS_ID}-${payer.charity ?? "none"}-${origin}` },
  )
  const saved = await savePendingPayment(
    {
      application_id: payer.id,
      user_id: payer.userId,
      livemode,
      attempt,
      stripe_session_id: session.id,
      amount_cents: amount,
      currency: CURRENCY,
      charity: payer.charity,
      terms_id: TERMS_ID,
    },
    before,
  )
  if (!saved) {
    const winner = await paymentForApplication(payer.id, livemode)
    if (winner?.stripe_session_id !== session.id) throw new Error("coaching payment: another page was opened first")
  }
  if (!session.url) throw new Error("coaching payment: Stripe gave no page")
  return session.url
}

/** The owner took his yes back: a Stripe page still open for this application can no longer be paid. */
export async function closeOpenPayment(applicationId: string, mode: StripeMode): Promise<void> {
  const payment = await paymentForApplication(applicationId, mode === "live")
  if (!payment || payment.status === "paid") return
  const session = await readSession(payment.stripe_session_id)
  if (session?.status === "open") await getStripe().checkout.sessions.expire(session.id)
}

/**
 * What Stripe tells us by webhook, already proven to be from Stripe. "unknown": ours, but no row knows it (yet), so
 * the route answers an error and Stripe tries again.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<"done" | "ignored" | "unknown"> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object
      if (session.metadata?.kind !== KIND || !settled(session)) return "ignored"
      return (await recordSession(session)) ? "done" : "unknown"
    }
    case "charge.refunded": {
      const charge = event.data.object
      if (charge.metadata?.kind !== KIND) return "ignored"
      const intent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id
      if (!intent) return "ignored"
      return (await markRefunded(intent, charge.amount_refunded)) ? "done" : "unknown"
    }
    default:
      return "ignored"
  }
}
