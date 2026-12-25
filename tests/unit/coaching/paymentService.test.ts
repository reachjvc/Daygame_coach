// @vitest-environment node
/** Paying for coaching: one Stripe page per application, the server's price, and only Stripe's word makes it paid. */
import type Stripe from "stripe"
import { beforeEach, describe, expect, it, vi } from "vitest"

const repo = vi.hoisted(() => ({ paymentForApplication: vi.fn(), savePendingPayment: vi.fn(), markPaid: vi.fn(), markRefunded: vi.fn() }))
const sessions = vi.hoisted(() => ({ create: vi.fn(), retrieve: vi.fn(), expire: vi.fn() }))
const send = vi.hoisted(() => vi.fn())
vi.mock("@/src/email/sendEmail", () => ({ sendEmail: send, SITE_EMAIL: "support@example.com" }))
vi.mock("@/src/db/coachingPaymentsRepo", () => repo)
vi.mock("@/src/settings/stripe", () => ({ getStripe: () => ({ checkout: { sessions } }) }))

import { closeOpenPayment, handleStripeEvent, payState, startPayment } from "@/src/coaching/paymentService"
import { TERMS_ID } from "@/src/coaching/terms"
import offer from "@/src/quit/data/offer.json"

const CENTS = offer.coachingPriceUsd * 100
const payer = { id: "app-1", email: "alex@example.com", userId: "user-1" }
const row = { id: "row-1", status: "pending", attempt: 1, stripe_session_id: "cs_1", amount_cents: CENTS, refunded_cents: 0, terms_id: TERMS_ID }
const page = (over = {}) => ({ id: "cs_1", customer_email: "alex@example.com", status: "open", payment_status: "unpaid", url: "https://pay/1", amount_total: CENTS, currency: "usd", payment_intent: null, ...over })
const paidPage = page({ status: "complete", payment_status: "paid", url: null, payment_intent: "pi_1" })
const start = () => startPayment(payer, "test", "https://site")

beforeEach(() => {
  for (const f of [...Object.values(repo), ...Object.values(sessions)]) f.mockReset()
  repo.paymentForApplication.mockResolvedValue(null)
  repo.savePendingPayment.mockResolvedValue(true)
  repo.markPaid.mockResolvedValue(true)
  repo.markRefunded.mockResolvedValue(true)
  send.mockReset().mockResolvedValue("sent")
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_x")
  sessions.create.mockResolvedValue(page({ id: "cs_new", url: "https://pay/new" }))
})

describe("starting a payment", () => {
  it("asks for the price in offer.json, once, and remembers the page before handing it out", async () => {
    expect(await start()).toBe("https://pay/new")
    const [asked] = sessions.create.mock.calls[0]!
    expect(asked).toMatchObject({ mode: "payment", payment_method_types: ["card"], customer_email: "alex@example.com" })
    expect(asked.line_items[0].price_data).toMatchObject({ currency: "usd", unit_amount: CENTS })
    expect(repo.savePendingPayment).toHaveBeenCalledWith(expect.objectContaining({ stripe_session_id: "cs_new", livemode: false, terms_id: TERMS_ID }), null)
  })
  it("gives the same page back while it is open", async () => {
    repo.paymentForApplication.mockResolvedValue(row)
    sessions.retrieve.mockResolvedValue(page())
    expect(await start()).toBe("https://pay/1")
    expect(sessions.create).not.toHaveBeenCalled()
  })
  it("closes the old page before making one at a new price", async () => {
    repo.paymentForApplication.mockResolvedValue(row)
    sessions.retrieve.mockResolvedValue(page({ amount_total: 100 }))
    expect(await start()).toBe("https://pay/new")
    expect(sessions.expire).toHaveBeenCalledWith("cs_1")
  })
  it("makes a new page when the old one ran out", async () => {
    repo.paymentForApplication.mockResolvedValue(row)
    sessions.retrieve.mockResolvedValue(page({ status: "expired", url: null }))
    expect(await start()).toBe("https://pay/new")
    expect(repo.savePendingPayment).toHaveBeenCalledWith(expect.objectContaining({ attempt: 2 }), row)
  })
  it("never charges twice: a paid row, or a page Stripe says is paid, makes no new page", async () => {
    repo.paymentForApplication.mockResolvedValue({ ...row, status: "paid" })
    expect(await start()).toBeNull()
    repo.paymentForApplication.mockResolvedValue(row)
    sessions.retrieve.mockResolvedValue(paidPage)
    expect(await start()).toBeNull()
    expect(repo.markPaid).toHaveBeenCalledWith("cs_1", { paymentIntentId: "pi_1", amountCents: CENTS, currency: "usd" })
    expect(sessions.create).not.toHaveBeenCalled()
  })
  it("does not hand out a page it could not remember", async () => {
    repo.savePendingPayment.mockResolvedValue(false)
    await expect(start()).rejects.toThrow("another page was opened first")
  })
})

describe("when the owner takes his yes back", () => {
  it("a page still open can no longer be paid", async () => {
    repo.paymentForApplication.mockResolvedValue(row)
    sessions.retrieve.mockResolvedValue(page())
    await closeOpenPayment("app-1", "test")
    expect(sessions.expire).toHaveBeenCalledWith("cs_1")
  })
  it("a paid one is left alone", async () => {
    repo.paymentForApplication.mockResolvedValue({ ...row, status: "paid" })
    await closeOpenPayment("app-1", "test")
    expect(sessions.expire).not.toHaveBeenCalled()
  })
})

describe("where a payment stands", () => {
  it("is paid as soon as Stripe says so, before the webhook arrives", async () => {
    repo.paymentForApplication.mockResolvedValue(row)
    sessions.retrieve.mockResolvedValue(paidPage)
    expect(await payState("app-1", "test")).toBe("paid")
    expect(repo.markPaid).toHaveBeenCalled()
  })
  it("is processing while the bank has not answered", async () => {
    repo.paymentForApplication.mockResolvedValue(row)
    sessions.retrieve.mockResolvedValue(page({ status: "complete" }))
    expect(await payState("app-1", "test")).toBe("processing")
  })
  it("is refunded only when all of it went back", async () => {
    repo.paymentForApplication.mockResolvedValue({ ...row, status: "paid", refunded_cents: 100 })
    expect(await payState("app-1", "test")).toBe("paid")
    repo.paymentForApplication.mockResolvedValue({ ...row, status: "paid", refunded_cents: CENTS })
    expect(await payState("app-1", "test")).toBe("refunded")
  })
})

describe("Stripe's events", () => {
  const event = (type: string, object: object) => ({ type, data: { object } }) as unknown as Stripe.Event
  const ours = { metadata: { kind: "coaching" } }

  it("a paid page is written down", async () => {
    expect(await handleStripeEvent(event("checkout.session.completed", { ...paidPage, ...ours }))).toBe("done")
    expect(repo.markPaid).toHaveBeenCalled()
  })
  it("emails the buyer the whole terms and the way out, once per payment", async () => {
    await handleStripeEvent(event("checkout.session.completed", { ...paidPage, ...ours }))
    const [mail] = send.mock.calls[0]!
    expect(mail.to).toBe("alex@example.com")
    // The same payment gives the same key, which is what makes Resend send it once.
    expect(mail.key).toContain("cs_1")
    for (const part of [TERMS_ID, "/withdraw", "Withdrawal form"]) expect(mail.text).toContain(part)
  })
  it("a terms email that did not go out is an error, so Stripe tells us again", async () => {
    for (const result of ["failed", "off"]) {
      send.mockResolvedValue(result)
      await expect(handleStripeEvent(event("checkout.session.completed", { ...paidPage, ...ours }))).rejects.toThrow("did not go out")
    }
  })
  it("a rehearsal works without an email key", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x")
    send.mockResolvedValue("off")
    expect(await handleStripeEvent(event("checkout.session.completed", { ...paidPage, ...ours }))).toBe("done")
  })
  it("a finished page that is not paid yet is not written as paid", async () => {
    await handleStripeEvent(event("checkout.session.completed", { ...page({ status: "complete" }), ...ours }))
    expect(repo.markPaid).not.toHaveBeenCalled()
  })
  it("another product's payment is left alone", async () => {
    expect(await handleStripeEvent(event("checkout.session.completed", { ...paidPage, metadata: {} }))).toBe("ignored")
    expect(repo.markPaid).not.toHaveBeenCalled()
  })
  it("money sent back is written down", async () => {
    expect(await handleStripeEvent(event("charge.refunded", { ...ours, payment_intent: "pi_1", amount_refunded: 500 }))).toBe("done")
    expect(repo.markRefunded).toHaveBeenCalledWith("pi_1", 500)
  })
  it("a payment no row knows is reported, so Stripe tries again", async () => {
    repo.markPaid.mockResolvedValue(false)
    expect(await handleStripeEvent(event("checkout.session.completed", { ...paidPage, ...ours }))).toBe("unknown")
  })
})
