// @vitest-environment node
/** /api/quit/coach: what the route answers, with the table behind it replaced. */
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const add = vi.fn()
vi.mock("@/src/db/coachingApplicationsRepo", () => ({ addCoachingApplication: (...a: unknown[]) => add(...a) }))

import { POST } from "@/app/api/quit/coach/route"
import { COACH_WORDING_ID } from "@/src/quit/coachApply"

const good = { name: "Alex", email: "alex@example.com", quitting: "nicotine", why: "Tomorrow.", consent: COACH_WORDING_ID, hp: "" }
let n = 0
const call = (body: unknown, headers: Record<string, string> = {}, address = `10.0.0.${++n}`) =>
  POST(
    new NextRequest("http://localhost/api/quit/coach", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": address, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  )

beforeEach(() => add.mockReset().mockResolvedValue("saved"))

describe("POST /api/quit/coach", () => {
  it("stores a good application and answers sent", async () => {
    const r = await call(good)
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ sent: true })
    expect(add).toHaveBeenCalledWith({ name: "Alex", email: "alex@example.com", quitting: "nicotine", why: "Tomorrow." })
  })

  it("answers sent, not an error, for an email that already applied", async () => {
    add.mockResolvedValue("duplicate")
    expect(await (await call(good)).json()).toEqual({ sent: true })
  })

  it("answers 400 and stores nothing when the box was not ticked", async () => {
    const r = await call({ ...good, consent: "" })
    expect(r.status).toBe(400)
    expect(add).not.toHaveBeenCalled()
  })

  it("answers sent and stores nothing for a script that filled the trap field", async () => {
    const r = await call({ ...good, hp: "spam" })
    expect(await r.json()).toEqual({ sent: true })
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
    await call(good)
    expect(JSON.stringify(log.mock.calls)).not.toContain("alex@example.com")
    log.mockRestore()
  })
})
