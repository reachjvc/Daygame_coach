// @vitest-environment node
/** /api/quit/coach: what the route answers, with the account check and the table behind it replaced. */
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const add = vi.fn()
const signIn = vi.fn()
const email = vi.fn()
const open = vi.fn()
vi.mock("@/src/coaching/calls/callService", () => ({ bookingOpen: () => open() }))
vi.mock("@/src/db/coachingApplicationsRepo", () => ({ addCoachingApplication: (...a: unknown[]) => add(...a) }))
vi.mock("@/src/db/supabase", () => ({ createServerSupabaseClient: async () => ({}) }))
vi.mock("@/src/db/authResilience", () => ({ checkSignIn: () => signIn() }))

vi.mock("@/src/email/sendEmail", () => ({ SITE_EMAIL: "support@example.com", sendEmail: (...a: unknown[]) => email(...a) }))

import { GET, POST } from "@/app/api/quit/coach/route"
import { COACH_WORDING_ID } from "@/src/quit/coachApply"

const ME = { id: "user-1", email: "alex@example.com", email_confirmed_at: "2026-12-24T10:00:00Z" }
const good = { name: "Alex", quitting: "nicotine", why: "Tomorrow.", adult: true, consent: COACH_WORDING_ID, hp: "" }
let n = 0
const call = (body: unknown, headers: Record<string, string> = {}, address = `10.0.0.${++n}`) =>
  POST(
    new NextRequest("http://localhost/api/quit/coach", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": address, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  )

beforeEach(() => {
  email.mockReset().mockResolvedValue("sent")
  open.mockReset().mockResolvedValue(false)
  add.mockReset().mockResolvedValue("saved")
  signIn.mockReset().mockResolvedValue({ state: "signed-in", user: ME })
})

describe("POST /api/quit/coach", () => {
  it("stores a good application under the signed-in account's id and email, and answers sent", async () => {
    const r = await call({ ...good, email: "someone.else@example.com" })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ sent: true, book: null })
    expect(add).toHaveBeenCalledWith({ userId: "user-1", email: "alex@example.com" }, { name: "Alex", quitting: "nicotine", why: "Tomorrow." })
  })

  it("emails him that someone applied, without who or what (health data)", async () => {
    await call({ ...good, why: "a very private reason" })
    expect(email).toHaveBeenCalledTimes(1)
    expect(email.mock.calls[0]![0]).toMatchObject({ to: "support@example.com" })
    expect(JSON.stringify(email.mock.calls)).not.toMatch(/a very private reason|Alex|alex@|nicotine/)
  })

  it("says where to pick a time once booking is open", async () => {
    open.mockResolvedValue(true)
    expect(await (await call(good)).json()).toEqual({ sent: true, book: "/coaching/call" })
  })

  it("emails nothing for a second try from the same account", async () => {
    add.mockResolvedValue("duplicate")
    await call(good)
    expect(email).not.toHaveBeenCalled()
  })

  it("answers sent when the application is saved but the alert fails", async () => {
    email.mockResolvedValue("failed")
    expect(await (await call(good)).json()).toEqual({ sent: true, book: null })
  })

  it("answers 401 and stores nothing when nobody is signed in", async () => {
    signIn.mockResolvedValue({ state: "signed-out" })
    expect((await call(good)).status).toBe(401)
    expect(add).not.toHaveBeenCalled()
  })

  it("answers 401 and stores nothing for an account whose email is not confirmed", async () => {
    signIn.mockResolvedValue({ state: "signed-in", user: { ...ME, email_confirmed_at: null } })
    expect((await call(good)).status).toBe(401)
    expect(add).not.toHaveBeenCalled()
  })

  it("answers 503, not 401, when it could not tell who is signed in", async () => {
    signIn.mockResolvedValue({ state: "unknown" })
    expect((await call(good)).status).toBe(503)
    expect(add).not.toHaveBeenCalled()
  })

  it("answers sent, not an error, for an account that already applied", async () => {
    add.mockResolvedValue("duplicate")
    expect(await (await call(good)).json()).toEqual({ sent: true, book: null })
  })

  it("answers 400 and stores nothing when a box was not ticked", async () => {
    expect((await call({ ...good, consent: "" })).status).toBe(400)
    expect((await call({ ...good, adult: false })).status).toBe(400)
    expect(add).not.toHaveBeenCalled()
  })

  it("answers sent and stores nothing for a script that filled the trap field", async () => {
    const r = await call({ ...good, hp: "spam" })
    expect(await r.json()).toEqual({ sent: true, book: null })
    expect(add).not.toHaveBeenCalled()
  })

  it("answers 503 when the table is full or unreachable", async () => {
    add.mockResolvedValueOnce("full")
    expect((await call(good)).status).toBe(503)
    add.mockRejectedValueOnce(new Error("down"))
    expect((await call(good)).status).toBe(503)
  })

  it("refuses a request from another site", async () => {
    expect((await call(good, { origin: "https://evil.example" })).status).toBe(403)
    expect(add).not.toHaveBeenCalled()
  })

  it("refuses a body that is not JSON text of the right type", async () => {
    expect((await call(good, { "content-type": "text/plain" })).status).toBe(415)
    expect((await call("{not json")).status).toBe(400)
  })

  it("refuses a body over 4 KB", async () => {
    expect((await call({ ...good, why: "x".repeat(5000) })).status).toBe(413)
  })

  it("answers 429 on the sixth try from one address in an hour", async () => {
    const address = "203.0.113.9"
    for (let i = 0; i < 5; i++) expect((await call(good, {}, address)).status).toBe(200)
    expect((await call(good, {}, address)).status).toBe(429)
    expect((await call(good, {}, "203.0.113.10")).status).toBe(200)
  })

  it("never puts what was typed in an error message it logs", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    add.mockRejectedValueOnce(new Error("coaching application save failed: 23505"))
    await call({ ...good, why: "a very private reason" })
    expect(JSON.stringify(log.mock.calls)).not.toContain("a very private reason")
    log.mockRestore()
  })
})

describe("GET /api/quit/coach", () => {
  it("gives the signed-in account's email", async () => {
    expect(await (await GET()).json()).toEqual({ email: "alex@example.com" })
  })

  it("gives null when nobody is signed in, or the email is not confirmed", async () => {
    signIn.mockResolvedValueOnce({ state: "signed-out" })
    expect(await (await GET()).json()).toEqual({ email: null })
    signIn.mockResolvedValueOnce({ state: "signed-in", user: { ...ME, email_confirmed_at: null } })
    expect(await (await GET()).json()).toEqual({ email: null })
  })

  it("answers 503 when it could not tell", async () => {
    signIn.mockResolvedValueOnce({ state: "unknown" })
    expect((await GET()).status).toBe(503)
  })
})
