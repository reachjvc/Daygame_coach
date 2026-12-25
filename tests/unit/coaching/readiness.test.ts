// @vitest-environment node
/** When coaching may be paid for: every setting in place, and the right kind of Stripe key in the right place. */
import { describe, expect, it } from "vitest"

import { readiness, sellerFrom } from "@/src/coaching/readiness"

const SELLER = { SELLER_NAME: "Test Coaching", SELLER_ADDRESS: "Street 1, 1000 City", SELLER_CVR: "12 34 56 78", SELLER_EMAIL: "me@example.com", SELLER_PHONE: "+45 00 00 00 00" }
const LIVE = { ...SELLER, STRIPE_SECRET_KEY: "sk_live_x", STRIPE_WEBHOOK_SECRET: "whsec_x", VERCEL_ENV: "production" }
const TEST = { STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: "whsec_x" }
const visitor = { owner: false, termsApproved: true }

describe("real money", () => {
  it("is taken once every setting is in", () => {
    expect(readiness(LIVE, visitor)).toEqual({ open: true, mode: "live", missing: [] })
  })
  it.each(["SELLER_NAME", "SELLER_ADDRESS", "SELLER_CVR", "SELLER_EMAIL", "SELLER_PHONE", "STRIPE_WEBHOOK_SECRET"])("is refused without %s, which is named", (name) => {
    const r = readiness({ ...LIVE, [name]: " " }, visitor)
    expect(r.open).toBe(false)
    expect(r.missing.join()).toContain(name)
  })
  it("is refused until the terms are approved", () => {
    expect(readiness(LIVE, { owner: true, termsApproved: false }).open).toBe(false)
  })
  it("is refused anywhere but the live site", () => {
    expect(readiness({ ...LIVE, VERCEL_ENV: "preview" }, visitor).open).toBe(false)
    expect(readiness({ ...LIVE, VERCEL_ENV: undefined }, visitor).open).toBe(false)
  })
})

describe("a Stripe test key", () => {
  it("opens the pay page off the live site, with no CVR yet", () => {
    expect(readiness(TEST, { owner: false, termsApproved: false })).toMatchObject({ open: true, mode: "test" })
  })
  it("on the live site opens it for the owner only, so nobody pays with a test card", () => {
    const live = { ...TEST, VERCEL_ENV: "production" }
    expect(readiness(live, visitor).open).toBe(false)
    expect(readiness(live, { ...visitor, owner: true }).open).toBe(true)
  })
})

it("no key: closed", () => {
  expect(readiness({}, { owner: true, termsApproved: true })).toMatchObject({ open: false, mode: null })
})

it("a CVR that is not 8 digits does not count", () => {
  expect(sellerFrom({ SELLER_CVR: "1234567" }).cvr).toBeNull()
  expect(sellerFrom(SELLER).cvr).toBe("12345678")
})
