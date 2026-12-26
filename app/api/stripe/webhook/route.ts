import type { NextRequest } from "next/server"
import type Stripe from "stripe"

import { closeCalls } from "@/src/coaching/calls/callService"
import { handleStripeEvent } from "@/src/coaching/paymentService"
import { json, readCapped } from "@/src/quit/requestRules"
import { getStripe } from "@/src/settings/stripe"

/**
 * STRIPE TELLS US A PAYMENT WENT THROUGH, OR MONEY WENT BACK.
 *
 * Open to the internet on purpose: Stripe has no account here. The lock is Stripe's signature over the exact bytes,
 * made with STRIPE_WEBHOOK_SECRET; anything else gets 400 and nothing is read from it.
 *
 * POST -> 200 written down, or not ours | 400 not from Stripe | 413 too big | 500 try again (Stripe does, for days)
 *      -> 503 payments are not set up
 */
const MAX_BYTES = 256 * 1024

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim()
  if (!secret || !process.env.STRIPE_SECRET_KEY) return json({ error: "Payments are not set up" }, 503)
  const body = await readCapped(request, MAX_BYTES)
  if (body === null) return json({ error: "Too big" }, 413)

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(body, request.headers.get("stripe-signature") ?? "", secret)
  } catch {
    return json({ error: "Not signed by Stripe" }, 400)
  }

  try {
    const result = await handleStripeEvent(event)
    // All his money is on its way back: a call still booked comes off.
    if (result === "done" && event.type === "charge.refunded") {
      const { amount, amount_refunded: back, metadata } = event.data.object
      if (back >= amount && metadata?.application_id) await closeCalls(metadata.application_id)
    }
    if (result !== "unknown") return json({ received: true })
    console.error(`Stripe webhook: ${event.type} ${event.id} names a payment we do not know`)
  } catch (error) {
    console.error(`Stripe webhook: ${event.type} ${event.id} failed:`, error instanceof Error ? error.message : "unknown")
  }
  return json({ error: "Try again" }, 500)
}
