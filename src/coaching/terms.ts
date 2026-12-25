import coaching from "@/src/quit/data/coaching.json"
import { getOffer } from "@/src/quit/offer"

import { BRAND } from "@/src/shared/brand"
import { ROUTES } from "@/src/shared/routes"

import type { Seller } from "./readiness"
import terms from "./terms.json"

/**
 * THE COACHING TERMS: one text (terms.json) for /terms, the tick on /coaching and the copy he emails to a buyer.
 *
 * Danish distance-selling law: the buyer sees who sells, the price and his 14 days before he pays, asks himself for an
 * early start, and gets the terms in something he can keep (an email holding the text; a link is not enough).
 * `id` is stored with each payment. After the first real sale never change a wording in place: make v2.
 * `approvedOn` is null until the owner has read them; until then real money is refused (readiness.ts).
 */
export const TERMS_ID: string = terms.id
export const TERMS_TITLE: string = terms.title
export const TERMS_TICK: string = terms.tick
export const termsApproved = (): boolean => (terms.approvedOn as string | null) !== null

export interface TermsSection {
  id: string
  heading: string
  items: string[]
}

/** What each thing he can quit is called in "free of ...", as on the quit page. */
const FREE_OF: Record<string, string> = {
  alcohol: "drinking",
  weed: "weed",
  porn: "porn",
  gambling: "gambling",
  gaming: "gaming",
  phone: "scrolling",
}

/** The owner's guarantee line, with "nicotine-free" turned into what this person quits. Null: no one in particular. */
export function guaranteeFor(quitting: string | null): string {
  const line = getOffer().guaranteeLine ?? ""
  if (quitting === "nicotine") return line
  return line.replace("nicotine-free", `free of ${(quitting && FREE_OF[quitting]) || "what you came to quit"}`)
}

export const coachingSteps = (): string[] => coaching.steps.map((s) => s.replaceAll("{days}", String(getOffer().days)))

export function termsSections(seller: Seller): TermsSection[] {
  const offer = getOffer()
  const values: Record<string, string> = {
    name: seller.name ?? "[your business name]",
    address: seller.address ?? "[your address]",
    cvr: seller.cvr ?? "[your CVR]",
    email: seller.email,
    withdraw: `${BRAND.domain}${ROUTES.withdraw}`,
    phone: seller.phone ?? "[your phone number]",
    days: String(offer.days),
    price: String(offer.coachingPriceUsd),
    guarantee: guaranteeFor(null),
  }
  const fill = (t: string) => t.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole)
  return terms.sections.map((s) => ({
    id: s.id,
    heading: s.heading,
    items: s.items.flatMap((i) => (i === "{steps}" ? coachingSteps() : [fill(i)])),
  }))
}

/** The whole text, to paste into the email a buyer gets. */
export function termsAsText(seller: Seller): string {
  return [`${TERMS_TITLE} (${TERMS_ID})`, ...termsSections(seller).map((s) => `${s.heading}\n${s.items.map((i) => `- ${i}`).join("\n")}`)].join("\n\n")
}
