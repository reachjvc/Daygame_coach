// @vitest-environment node
/** The pay button and the owner's buttons are server actions, reachable by a direct POST: each checks everything itself. */
import { beforeEach, describe, expect, it, vi } from "vitest"

const access = vi.hoisted(() => ({ value: {} as object }))
const apps = vi.hoisted(() => ({ acceptedApplication: vi.fn(), setCoachingStatus: vi.fn() }))
const start = vi.hoisted(() => vi.fn())
const close = vi.hoisted(() => vi.fn())
vi.mock("@/src/coaching/access", () => ({ coachingAccess: async () => access.value }))
vi.mock("@/src/db/coachingApplicationsRepo", () => apps)
vi.mock("@/src/coaching/paymentService", () => ({ startPayment: start, closeOpenPayment: close }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: async () => new Headers({ origin: "https://site" }) }))
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`to ${to}`)
  },
}))

import { answerApplication } from "@/app/admin/coaching/actions"
import { payForCoaching } from "@/app/coaching/actions"
import { TERMS_ID } from "@/src/coaching/terms"

const ID = "8c75ac0e-e4d2-4bad-801e-551742909afb"
const form = (fields: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(fields)) f.set(k, v)
  return f
}
const ticked = () => form({ terms: TERMS_ID })
const open = { userId: "user-1", owner: false, ready: { open: true, mode: "test", missing: [] } }

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  access.value = open
  apps.acceptedApplication.mockReset().mockResolvedValue({ id: ID, name: "Alex", email: "alex@example.com", quitting: "weed" })
  apps.setCoachingStatus.mockReset()
  start.mockReset().mockResolvedValue("https://pay/1")
})

describe("Pay", () => {
  it("sends an accepted man to Stripe's page", async () => {
    await expect(payForCoaching(ticked())).rejects.toThrow("to https://pay/1")
    expect(start).toHaveBeenCalledWith(expect.objectContaining({ id: ID, userId: "user-1", email: "alex@example.com" }), "test", "https://site")
  })
  it("refuses while payments are closed, signed out, or not accepted", async () => {
    access.value = { ...open, ready: { open: false, mode: "test", missing: [] } }
    await expect(payForCoaching(ticked())).rejects.toThrow("Not allowed")
    access.value = { ...open, userId: null }
    await expect(payForCoaching(ticked())).rejects.toThrow("Not allowed")
    access.value = open
    apps.acceptedApplication.mockResolvedValue(null)
    await expect(payForCoaching(ticked())).rejects.toThrow("Not allowed")
    expect(start).not.toHaveBeenCalled()
  })
  it("needs the tick under the terms in use now", async () => {
    await expect(payForCoaching(form({}))).rejects.toThrow("problem=terms")
    await expect(payForCoaching(form({ terms: "coaching-terms-v0" }))).rejects.toThrow("problem=terms")
    expect(start).not.toHaveBeenCalled()
  })
  it("says so on the page when Stripe does not answer", async () => {
    start.mockRejectedValue(new Error("away"))
    await expect(payForCoaching(ticked())).rejects.toThrow("problem=stripe")
  })
})

describe("the owner's buttons", () => {
  it("refuse anyone else", async () => {
    await expect(answerApplication(form({ id: ID, status: "accepted" }))).rejects.toThrow("Not allowed")
    expect(apps.setCoachingStatus).not.toHaveBeenCalled()
  })
  it("undoing a yes closes the page he could still pay on; a yes does not", async () => {
    close.mockReset()
    access.value = { ...open, owner: true }
    await answerApplication(form({ id: ID, status: "accepted" }))
    expect(close).not.toHaveBeenCalled()
    await answerApplication(form({ id: ID, status: "called" }))
    expect(close).toHaveBeenCalledWith(ID, "test")
  })
  it("store his answer, and only a known one", async () => {
    access.value = { ...open, owner: true }
    await answerApplication(form({ id: ID, status: "accepted" }))
    expect(apps.setCoachingStatus).toHaveBeenCalledWith(ID, "accepted")
    await expect(answerApplication(form({ id: ID, status: "paid" }))).rejects.toThrow("Not an answer")
  })
})
