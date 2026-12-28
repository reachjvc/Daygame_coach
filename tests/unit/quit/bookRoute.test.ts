// @vitest-environment node
/** /api/quit/book: who gets their book by email, and how often. The account, the yes and the email are replaced. */
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const signIn = vi.fn()
const consent = vi.fn()
const email = vi.fn()
const update = vi.fn()
vi.mock("@/src/db/supabase", () => ({
  createServerSupabaseClient: async () => ({}),
  createAdminSupabaseClient: () => ({ auth: { admin: { updateUserById: (...a: unknown[]) => update(...a) } } }),
}))
vi.mock("@/src/db/authResilience", () => ({ checkSignIn: () => signIn() }))
vi.mock("@/src/db/consentRepo", () => ({ hasConsent: () => consent() }))
vi.mock("@/src/email/sendEmail", () => ({ sendEmail: (...a: unknown[]) => email(...a) }))

import { POST } from "@/app/api/quit/book/route"

const NOW = new Date("2026-12-26T12:00:00Z")
const me = (sentAt?: string) => ({
  state: "signed-in",
  user: { id: "user-1", email: "sam@example.com", email_confirmed_at: "2026-12-26T10:00:00Z", app_metadata: sentAt ? { quit_book_emailed_at: sentAt } : {} },
})
const book = { title: "T", chapters: [{ name: "C", items: [{ q: "Q", n: 5, text: ["A"] }] }], no: [] }
const ask = (again: boolean, headers: Record<string, string> = {}) =>
  POST(new NextRequest("http://localhost/api/quit/book", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ book, again }) }))

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] })
  signIn.mockReset().mockResolvedValue(me())
  consent.mockReset().mockResolvedValue(true)
  email.mockReset().mockResolvedValue("sent")
  update.mockReset().mockResolvedValue({ error: null })
  return () => vi.useRealTimers()
})

describe("POST /api/quit/book", () => {
  it("sends the first book to the account's own email and notes when", async () => {
    expect(await (await ask(false)).json()).toEqual({ sent: true })
    expect(email.mock.calls[0]![0]).toMatchObject({ to: "sam@example.com", key: "quit-book-user-1" })
    expect(update).toHaveBeenCalledWith("user-1", { app_metadata: { quit_book_emailed_at: NOW.toISOString() } })
  })

  it("never sends a second one by itself", async () => {
    signIn.mockResolvedValue(me("2026-12-01T12:00:00Z"))
    expect((await ask(false)).status).toBe(200)
    expect(email).not.toHaveBeenCalled()
  })

  it("sends it again when the person asks", async () => {
    signIn.mockResolvedValue(me("2026-12-26T11:00:00Z"))
    await ask(true)
    expect(email).toHaveBeenCalledTimes(1)
  })

  it("sends nothing new for a second ask within ten minutes", async () => {
    signIn.mockResolvedValue(me("2026-12-26T11:55:00Z"))
    expect((await ask(true)).status).toBe(200)
    expect(email).not.toHaveBeenCalled()
  })

  it("sends nothing without the account's yes to keeping quit answers", async () => {
    consent.mockResolvedValue(false)
    expect((await ask(true)).status).toBe(403)
    expect(email).not.toHaveBeenCalled()
  })

  it("sends nothing when nobody is signed in", async () => {
    signIn.mockResolvedValue({ state: "signed-out" })
    expect((await ask(true)).status).toBe(401)
    expect(email).not.toHaveBeenCalled()
  })

  it("sends nothing for a page on another site", async () => {
    expect((await ask(true, { origin: "https://elsewhere.example" })).status).toBe(403)
    expect(email).not.toHaveBeenCalled()
  })

  it("does not note a book that did not go out", async () => {
    email.mockResolvedValue("failed")
    expect((await ask(false)).status).toBe(503)
    expect(update).not.toHaveBeenCalled()
  })
})
