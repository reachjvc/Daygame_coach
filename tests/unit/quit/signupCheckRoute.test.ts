// @vitest-environment node
/** /api/quit/signup/check: when the page that sent a sign-up is told its email is confirmed, and logged in. */
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const signIn = vi.fn()
const getUser = vi.fn()
const login = vi.fn()
vi.mock("@/src/db/supabase", () => ({
  createServerSupabaseClient: async () => ({ auth: { signInWithPassword: (...a: unknown[]) => login(...a) } }),
  createAdminSupabaseClient: () => ({ auth: { admin: { getUserById: (...a: unknown[]) => getUser(...a) } } }),
}))
vi.mock("@/src/db/authResilience", () => ({ checkSignIn: () => signIn() }))

import { POST } from "@/app/api/quit/signup/check/route"

const TICKET = "11111111-2222-4333-8444-555555555555"
const account = (over: object = {}) => ({ data: { user: { email: "sam@example.com", created_at: new Date().toISOString(), email_confirmed_at: new Date().toISOString(), ...over } }, error: null })
const ask = (body: object) =>
  POST(new NextRequest("http://localhost/api/quit/signup/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }))
const state = async (body: object) => ((await (await ask(body)).json()) as { state: string }).state

beforeEach(() => {
  signIn.mockReset().mockResolvedValue({ state: "signed-out" })
  getUser.mockReset().mockResolvedValue(account())
  login.mockReset().mockResolvedValue({ error: null })
})

describe("POST /api/quit/signup/check", () => {
  it("says waiting, and tries no log-in, while the email is not confirmed", async () => {
    getUser.mockResolvedValue(account({ email_confirmed_at: null }))
    expect(await state({ ticket: TICKET, password: "Secret-1" })).toBe("waiting")
    expect(login).not.toHaveBeenCalled()
  })

  it("says waiting for a ticket that belongs to nobody (the email already had an account)", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: { status: 404 } })
    expect(await state({ ticket: TICKET })).toBe("waiting")
  })

  it("says confirmed once the link was tapped", async () => {
    expect(await state({ ticket: TICKET })).toBe("confirmed")
  })

  it("logs the page in with the password typed on it, to the ticket's own account", async () => {
    expect(await state({ ticket: TICKET, password: "Secret-1" })).toBe("in")
    expect(login).toHaveBeenCalledWith({ email: "sam@example.com", password: "Secret-1" })
  })

  it("stays confirmed when the password is refused", async () => {
    login.mockResolvedValue({ error: { status: 400 } })
    expect(await state({ ticket: TICKET, password: "wrong" })).toBe("confirmed")
  })

  it("stops answering for a sign-up older than a day", async () => {
    getUser.mockResolvedValue(account({ created_at: new Date(Date.now() - 25 * 3_600_000).toISOString() }))
    expect(await state({ ticket: TICKET })).toBe("waiting")
  })

  it("refuses a ticket that is not an id", async () => {
    expect((await ask({ ticket: "sam@example.com" })).status).toBe(400)
    expect(getUser).not.toHaveBeenCalled()
  })
})
