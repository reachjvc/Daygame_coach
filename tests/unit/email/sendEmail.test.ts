// @vitest-environment node
/** The site's own emails go through Resend; without its key the caller is told "off", never "sent". */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { sendEmail, SITE_EMAIL } from "@/src/email/sendEmail"

const mail = { to: "sam@example.com", subject: "Hi", text: "Hello.", key: "k-1" }
const web = vi.fn()

beforeEach(() => {
  web.mockReset().mockResolvedValue(new Response("{}", { status: 200 }))
  vi.stubGlobal("fetch", web)
  vi.stubEnv("RESEND_API_KEY", "test-key")
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe("sendEmail", () => {
  it("answers off and calls nobody when the key is not set", async () => {
    vi.stubEnv("RESEND_API_KEY", "")
    expect(await sendEmail(mail)).toBe("off")
    expect(web).not.toHaveBeenCalled()
  })

  it("sends from the support address, with a key that stops the same email going twice", async () => {
    expect(await sendEmail(mail)).toBe("sent")
    const [, init] = web.mock.calls[0]!
    expect(init.headers["idempotency-key"]).toBe("k-1")
    expect(JSON.parse(init.body)).toMatchObject({ to: ["sam@example.com"], reply_to: SITE_EMAIL, text: "Hello." })
  })

  it("sends from the named sender with its pictures, and replies go there", async () => {
    await sendEmail({ ...mail, html: "<p>Hello.</p>", from: { name: "Jonas", address: "jonas@10kdaysclub.com" } })
    const body = JSON.parse(web.mock.calls[0]![1].body)
    expect(body).toMatchObject({ from: "Jonas <jonas@10kdaysclub.com>", reply_to: "jonas@10kdaysclub.com", html: "<p>Hello.</p>", text: "Hello." })
  })

  it("answers failed when Resend refuses or cannot be reached, and logs no address", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    web.mockResolvedValueOnce(new Response("{}", { status: 422 }))
    expect(await sendEmail(mail)).toBe("failed")
    web.mockRejectedValueOnce(new Error("sam@example.com unreachable"))
    expect(await sendEmail(mail)).toBe("failed")
    expect(JSON.stringify(log.mock.calls)).not.toContain("sam@example.com")
    log.mockRestore()
  })
})
