/**
 * ENDING A SUBSCRIPTION FOR AN ACCOUNT BEING DELETED (src/settings/settingsService.ts,
 * `cancelSubscriptionNow`; Plans/app.md step 5b and Q6).
 *
 * A running subscription is ended at once. Only a real Stripe failure may stop
 * the delete (src/account/deleteAccount.ts deletes nothing then); a
 * subscription Stripe does not know, or has already ended, must never block it.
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

/** The shape Stripe's library throws for "No such subscription". */
const noSuchSubscription = Object.assign(new Error("No such subscription: 'sub_test'"), {
  type: "StripeInvalidRequestError",
  code: "resource_missing",
  statusCode: 404,
})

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

  it("lets the delete go on when Stripe does not know the subscription", async () => {
    m.retrieve.mockRejectedValue(noSuchSubscription)

    await expect(cancelSubscriptionNow("sub_test")).resolves.toBeUndefined()
    expect(m.cancel).not.toHaveBeenCalled()
  })

  it("stops the delete when Stripe cannot be reached", async () => {
    m.retrieve.mockRejectedValue(Object.assign(new Error("connection reset"), { type: "StripeConnectionError" }))

    await expect(cancelSubscriptionNow("sub_1")).rejects.toMatchObject({ code: "STRIPE_ERROR" })
  })
})
