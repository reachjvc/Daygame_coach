// @vitest-environment node
/** /api/stripe/webhook: only a body Stripe signed is believed. The signatures here are made and checked by Stripe's own library. */
import { NextRequest } from "next/server"
import Stripe from "stripe"
import { beforeEach, describe, expect, it, vi } from "vitest"

const handle = vi.hoisted(() => vi.fn())
vi.mock("@/src/coaching/paymentService", () => ({ handleStripeEvent: handle }))
vi.mock("@/src/settings/stripe", async () => {
  const { default: S } = await import("stripe")
  return { getStripe: () => new S("sk_test_x") }
})

import { POST } from "@/app/api/stripe/webhook/route"

const SECRET = "whsec_test"
const body = JSON.stringify({ id: "evt_1", object: "event", type: "checkout.session.completed", data: { object: {} } })
const sign = (payload: string, secret = SECRET) => new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload, secret })
const call = (payload: string, signature?: string) =>
  POST(new NextRequest("http://localhost/api/stripe/webhook", { method: "POST", body: payload, headers: signature ? { "stripe-signature": signature } : {} }))

beforeEach(() => {
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET)
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x")
  vi.spyOn(console, "error").mockImplementation(() => {})
  handle.mockReset().mockResolvedValue("done")
})

describe("POST /api/stripe/webhook", () => {
  it("takes a body Stripe signed", async () => {
    expect((await call(body, sign(body))).status).toBe(200)
    expect(handle).toHaveBeenCalledWith(expect.objectContaining({ id: "evt_1" }))
  })
  it("refuses no signature, another secret's, and a body changed after signing", async () => {
    expect((await call(body)).status).toBe(400)
    expect((await call(body, sign(body, "whsec_other"))).status).toBe(400)
    expect((await call(body.replace("evt_1", "evt_2"), sign(body))).status).toBe(400)
    expect(handle).not.toHaveBeenCalled()
  })
  it("asks Stripe to try again when it could not be written down", async () => {
    handle.mockResolvedValue("unknown")
    expect((await call(body, sign(body))).status).toBe(500)
    handle.mockRejectedValue(new Error("database away"))
    expect((await call(body, sign(body))).status).toBe(500)
  })
  it("says so when payments are not set up", async () => {
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "")
    expect((await call(body, sign(body))).status).toBe(503)
  })
})
