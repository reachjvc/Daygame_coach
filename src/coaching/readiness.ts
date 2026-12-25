/**
 * MAY COACHING BE PAID FOR RIGHT NOW? Everything the owner has to fill in is a setting on the server, so taking real
 * money needs no new code: SELLER_NAME, SELLER_ADDRESS, SELLER_CVR, SELLER_PHONE,
 * STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, RESEND_API_KEY (each buyer is emailed the terms), and his yes to the terms (terms.json).
 *
 * TWO LOCKS ON THE KEYS:
 * - A test key on the live site opens the pay page for the owner's accounts only. Otherwise anyone he accepted could
 *   "pay" with Stripe's public test card.
 * - A real key works on the live site only, so a computer or preview build can never charge a real card.
 */
import { SITE_EMAIL } from "@/src/email/sendEmail"

export interface Seller {
  name: string | null
  address: string | null
  cvr: string | null
  email: string
  phone: string | null
}

export type StripeMode = "live" | "test"

export interface Readiness {
  open: boolean
  mode: StripeMode | null
  /** What is still missing before real money can be taken, in plain words. Empty: ready. */
  missing: string[]
}

type Env = Record<string, string | undefined>

const read = (v: string | undefined): string | null => v?.trim() || null

export function sellerFrom(env: Env): Seller {
  const cvr = read(env.SELLER_CVR)?.replace(/\s/g, "") ?? null
  return {
    name: read(env.SELLER_NAME),
    address: read(env.SELLER_ADDRESS),
    cvr: cvr && /^\d{8}$/.test(cvr) ? cvr : null,
    email: SITE_EMAIL,
    phone: read(env.SELLER_PHONE),
  }
}

export function stripeMode(key: string | undefined): StripeMode | null {
  const kind = /^(?:sk|rk)_(live|test)_/.exec(key?.trim() ?? "")?.[1]
  return kind === "live" || kind === "test" ? kind : null
}

export function readiness(env: Env, who: { owner: boolean; termsApproved: boolean }): Readiness {
  const seller = sellerFrom(env)
  const mode = stripeMode(env.STRIPE_SECRET_KEY)
  const webhook = read(env.STRIPE_WEBHOOK_SECRET)?.startsWith("whsec_") ?? false
  const missing = [
    !seller.name && "Business name (SELLER_NAME)",
    !seller.address && "Business address (SELLER_ADDRESS)",
    !seller.cvr && "CVR, 8 digits (SELLER_CVR)",
    !seller.phone && "Contact phone number (SELLER_PHONE)",
    !who.termsApproved && "Your yes to the terms",
    mode !== "live" && "Stripe's live key (STRIPE_SECRET_KEY)",
    !read(env.RESEND_API_KEY) && "Resend's key, to email buyers the terms (RESEND_API_KEY)",
    !webhook && "Stripe's webhook secret (STRIPE_WEBHOOK_SECRET)",
  ].filter((m): m is string => m !== false)

  const liveSite = env.VERCEL_ENV === "production"
  const open = mode === "live" ? liveSite && missing.length === 0 : mode === "test" && webhook && (!liveSite || who.owner)
  return { open, mode, missing }
}
