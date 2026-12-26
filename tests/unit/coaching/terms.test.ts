// @vitest-environment node
/** The coaching terms: filled from the owner's settings and offer, with what the law wants the buyer to see. */
import { describe, expect, it } from "vitest"

import { sellerFrom } from "@/src/coaching/readiness"
import { guaranteeFor, termsAsText, termsSummary, TERMS_TICK } from "@/src/coaching/terms"
import offer from "@/src/quit/data/offer.json"

const seller = { name: "Test Coaching", address: "Street 1", cvr: "12345678", email: "me@example.com", phone: "+45 00 00 00 00" }
const text = termsAsText(seller)

describe("the terms", () => {
  it("leave no blank unfilled", () => {
    expect(text).not.toMatch(/\{\w+\}/)
    expect(text).not.toContain("[your")
  })
  it("name the seller, the price and the 14 days", () => {
    for (const part of [...Object.values(seller), `$${offer.coachingPriceUsd}`, "within 14 days", "/withdraw"]) expect(text).toContain(part)
  })
  it("open with a short version that has no blanks and the real price", () => {
    const short = JSON.stringify(termsSummary(seller))
    expect(short).not.toMatch(/\{\w+\}/)
    expect(short).toContain(`$${offer.coachingPriceUsd}`)
  })
  it("show what is still missing as [your ...]", () => {
    expect(termsAsText(sellerFrom({}))).toContain("[your CVR]")
  })
  it("the tick asks for an early start and promises all the money back", () => {
    expect(TERMS_TICK).toMatch(/start right away/)
    expect(TERMS_TICK).toMatch(/all my money back/)
  })
})

describe("the guarantee", () => {
  it("is the owner's own line for nicotine", () => expect(guaranteeFor("nicotine")).toBe(offer.guaranteeLine))
  it("names what he quits instead", () => {
    expect(guaranteeFor("weed")).toContain("free of weed")
    expect(guaranteeFor("weed")).not.toContain("nicotine")
  })
})
