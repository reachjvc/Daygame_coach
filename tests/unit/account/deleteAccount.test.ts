import { beforeEach, describe, expect, it, vi } from "vitest"

/**
 * A running subscription is ended before the account goes, and if ending it
 * fails nothing is deleted: a deleted person must never go on being charged
 * (src/account/deleteAccount.ts, Plans/app.md Q6).
 */
const deleteUser = vi.fn()
const cancelSubscriptionNow = vi.fn()
const getActiveSubscriptionPurchase = vi.fn()

vi.mock("@/src/db/supabase", () => ({ createAdminSupabaseClient: () => ({ auth: { admin: { deleteUser } } }) }))
vi.mock("@/src/db/settingsRepo", () => ({ getActiveSubscriptionPurchase: (id: string) => getActiveSubscriptionPurchase(id) }))
vi.mock("@/src/settings/settingsService", () => ({ cancelSubscriptionNow: (u: string, s: string) => cancelSubscriptionNow(u, s) }))

import { deleteAccount } from "@/src/account/deleteAccount"

beforeEach(() => {
  vi.clearAllMocks()
  deleteUser.mockResolvedValue({ error: null })
})

describe("deleting an account that pays", () => {
  it("ends the subscription, then deletes the login", async () => {
    getActiveSubscriptionPurchase.mockResolvedValue({ stripe_subscription_id: "sub_1" })
    cancelSubscriptionNow.mockResolvedValue(undefined)

    await deleteAccount("u1")

    expect(cancelSubscriptionNow).toHaveBeenCalledWith("u1", "sub_1")
    expect(deleteUser).toHaveBeenCalledWith("u1")
    expect(cancelSubscriptionNow.mock.invocationCallOrder[0]).toBeLessThan(deleteUser.mock.invocationCallOrder[0]!)
  })

  it("deletes nothing when the subscription cannot be ended", async () => {
    getActiveSubscriptionPurchase.mockResolvedValue({ stripe_subscription_id: "sub_1" })
    cancelSubscriptionNow.mockRejectedValue(new Error("stripe down"))

    await expect(deleteAccount("u1")).rejects.toThrow("stripe down")
    expect(deleteUser).not.toHaveBeenCalled()
  })

  it("deletes a non-paying account without calling Stripe", async () => {
    getActiveSubscriptionPurchase.mockResolvedValue(null)

    await deleteAccount("u1")

    expect(cancelSubscriptionNow).not.toHaveBeenCalled()
    expect(deleteUser).toHaveBeenCalledWith("u1")
  })
})
