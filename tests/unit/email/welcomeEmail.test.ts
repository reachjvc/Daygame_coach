// @vitest-environment node
/** The welcome email: his words, sent from him, tried again when it did not go, and never sent twice. */
import { existsSync } from "node:fs"
import path from "node:path"
import { beforeEach, describe, expect, it, vi } from "vitest"

const claim = vi.hoisted(() => vi.fn())
const mark = vi.hoisted(() => vi.fn())
const send = vi.hoisted(() => vi.fn())
vi.mock("server-only", () => ({}))
vi.mock("@/src/db/welcomeEmailRepo", () => ({ claimWelcomeEmails: claim, markWelcomeEmailSent: mark }))
vi.mock("@/src/email/sendEmail", () => ({ sendEmail: send }))

import { welcomeEmail } from "@/src/email/welcomeEmail"
import { runWelcomeEmailClock } from "@/src/email/welcomeService"

const SAM = { user_id: "u-1", email: "sam@example.com" }
const KIM = { user_id: "u-2", email: "kim@example.com" }

beforeEach(() => {
  claim.mockReset().mockResolvedValue([SAM, KIM])
  mark.mockReset().mockResolvedValue(undefined)
  send.mockReset().mockResolvedValue("sent")
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("the email", () => {
  it("carries his closing question in both the picture version and the plain one", () => {
    const { html, text } = welcomeEmail(SAM.email, SAM.user_id)
    const question = "What thoughts and feelings come up when you think about quitting, or just before giving in?"
    expect(html).toContain(question)
    expect(text).toContain(question)
  })

  it("never says quit in the subject", () => {
    expect(welcomeEmail(SAM.email, SAM.user_id).subject).not.toMatch(/quit/i)
  })

  it("shows only pictures the site has", () => {
    const paths = [...welcomeEmail(SAM.email, SAM.user_id).html!.matchAll(/src="https:\/\/10kdaysclub\.com([^"]+)"/g)].map((m) => m[1]!)
    expect(paths).toHaveLength(2)
    expect(paths.filter((file) => !existsSync(path.join(process.cwd(), "public", file)))).toEqual([])
  })

  it("has one key per account, so the same person never gets two", () => {
    expect(welcomeEmail(SAM.email, SAM.user_id).key).toBe(welcomeEmail(SAM.email, SAM.user_id).key)
    expect(welcomeEmail(SAM.email, SAM.user_id).key).not.toBe(welcomeEmail(KIM.email, KIM.user_id).key)
  })
})

describe("the clock", () => {
  it("marks each email that went", async () => {
    expect(await runWelcomeEmailClock()).toEqual({ sent: 2, failed: 0 })
    expect(mark.mock.calls.map((c) => c[0])).toEqual(["u-1", "u-2"])
  })

  it.each(["failed", "off"])("does not mark one that answered %s, and still sends the next", async (answer) => {
    send.mockResolvedValueOnce(answer)
    expect(await runWelcomeEmailClock()).toEqual({ sent: 1, failed: 1 })
    expect(mark.mock.calls.map((c) => c[0])).toEqual(["u-2"])
  })
})
