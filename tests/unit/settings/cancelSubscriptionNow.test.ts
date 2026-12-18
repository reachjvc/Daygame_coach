/**
 * ENDING A SUBSCRIPTION FOR AN ACCOUNT BEING DELETED (src/settings/settingsService.ts,
 * `cancelSubscriptionNow`; Plans/app.md step 5b and Q6).
 *
 * A running subscription is ended at once. Only a real Stripe failure may stop
 * the delete (src/account/deleteAccount.ts then keeps the account); a
 * test-mode subscription, or one Stripe already ended, must never block it.
 */
import { beforeEach, describe, expect, it, vi } from "vitest"

import { cancelSubscriptionNow } from "@/src/settings/settingsService"

const m = vi.hoisted(() => ({
  retrieve: vi.fn(),
  cancel: vi.fn(async () => ({})),
}))

vi.mock("@/src/settings/stripe", () => ({
  getStripe: () => ({ subscriptions: { retrieve: m.retrieve, cancel: m.cancel } }),
}))

/** The shape Stripe's library throws for "not found", with the message Stripe sends. */
const notFound = (message: string) =>
  Object.assign(new Error(message), { type: "StripeInvalidRequestError", code: "resource_missing", statusCode: 404 })

/** A test-mode subscription asked for with the live key. */
const testModeSubscription = notFound(
  "No such subscription: 'sub_test'; a similar object exists in test mode, but a live mode key was used to make this request."
)

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => undefined)
})

describe("ending a subscription for a deleted account", () => {
  it("ends a running subscription at once", async () => {
    m.retrieve.mockResolvedValue({ status: "active" })

    await cancelSubscriptionNow("sub_1")

    expect(m.cancel).toHaveBeenCalledWith("sub_1")
  })

  it("leaves a subscription Stripe already ended alone", async () => {
    m.retrieve.mockResolvedValue({ status: "canceled" })

    await cancelSubscriptionNow("sub_1")

    expect(m.cancel).not.toHaveBeenCalled()
  })

  it("lets the delete go on for a test-mode subscription (no real money)", async () => {
    m.retrieve.mockRejectedValue(testModeSubscription)

    await expect(cancelSubscriptionNow("sub_test")).resolves.toBeUndefined()
    expect(m.cancel).not.toHaveBeenCalled()
  })

  it("stops the delete when Stripe cannot find the subscription for any other reason (wrong key)", async () => {
    m.retrieve.mockRejectedValue(notFound("No such subscription: 'sub_1'"))

    await expect(cancelSubscriptionNow("sub_1")).rejects.toMatchObject({ code: "STRIPE_ERROR" })
  })

  it("stops the delete when Stripe cannot be reached", async () => {
    m.retrieve.mockRejectedValue(Object.assign(new Error("connection reset"), { type: "StripeConnectionError" }))

    await expect(cancelSubscriptionNow("sub_1")).rejects.toMatchObject({ code: "STRIPE_ERROR" })
  })
})
