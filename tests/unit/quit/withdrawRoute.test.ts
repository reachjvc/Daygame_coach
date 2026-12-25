// @vitest-environment node
/** /api/quit/coach/withdraw: a buyer withdraws online (forbrugeraftaleloven § 20 a). The email sender is replaced. */
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const email = vi.fn()
vi.mock("@/src/email/sendEmail", () => ({ SITE_EMAIL: "support@example.com", sendEmail: (...a: unknown[]) => email(...a) }))

import { POST } from "@/app/api/quit/coach/withdraw/route"

const good = { name: "Søren O'Neil-Smith", email: "sam@example.com", ordered: "2027-01-15" }
let n = 0
const call = (body: unknown, address = `10.1.0.${++n}`) =>
  POST(
    new NextRequest("http://localhost/api/quit/coach/withdraw", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": address },
      body: JSON.stringify(body),
    }),
  )

beforeEach(() => {
  email.mockReset().mockResolvedValue("sent")
})

describe("POST /api/quit/coach/withdraw", () => {
  it("tells the coach and sends the buyer a receipt with what he said and when", async () => {
    const r = await call(good)
    expect(await r.json()).toEqual({ withdrawn: true, receipt: true })
    const [notice, receipt] = email.mock.calls.map((c) => c[0] as { to: string; text: string })
    expect(notice!.to).toBe("support@example.com")
    expect(receipt!.to).toBe("sam@example.com")
    for (const part of [good.name, good.ordered, "Withdrawal sent:"]) expect(receipt!.text).toContain(part)
  })

  it("answers 503, never 'withdrawn', when the coach could not be told", async () => {
    email.mockResolvedValue("off")
    const r = await call(good)
    expect(r.status).toBe(503)
    expect(email).toHaveBeenCalledTimes(1)
  })

  it("says so when only the buyer's receipt failed", async () => {
    email.mockResolvedValueOnce("sent").mockResolvedValueOnce("failed")
    expect(await (await call(good)).json()).toEqual({ withdrawn: true, receipt: false })
  })

  it.each([
    ["no name", { ...good, name: " " }],
    ["a link in the name (it is echoed in an email)", { ...good, name: "win at http://evil.example" }],
    ["two addresses in the email", { ...good, email: "a@example.com,b@example.com" }],
    ["no day", { ...good, ordered: "" }],
  ])("answers 400 and emails nobody for %s", async (_what, body) => {
    expect((await call(body)).status).toBe(400)
    expect(email).not.toHaveBeenCalled()
  })

  it("answers 429 on the sixth try from one address in an hour", async () => {
    for (let i = 0; i < 5; i++) expect((await call(good, "203.0.113.20")).status).toBe(200)
    expect((await call(good, "203.0.113.20")).status).toBe(429)
  })
})
