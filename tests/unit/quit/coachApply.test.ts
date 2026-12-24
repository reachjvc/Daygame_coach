/** WHAT /api/quit/coach ACCEPTS (src/quit/coachApply.ts): one free-call application, with both boxes ticked. */
import { describe, expect, it } from "vitest"
import add from "@/src/quit/page/data/add.json"
import { COACH_QUIT_CHOICES, COACH_WORDING, COACH_WORDING_ID, parseCoachApplication } from "@/src/quit/coachApply"

const good = { name: "Alex", quitting: "nicotine", why: "I keep saying tomorrow.", adult: true, consent: COACH_WORDING_ID, hp: "" }

describe("parseCoachApplication", () => {
  it("accepts a full application", () => {
    expect(parseCoachApplication(good)).toEqual({
      kind: "application",
      value: { name: "Alex", quitting: "nicotine", why: "I keep saying tomorrow." },
    })
  })

  it("trims and flattens spaces and line breaks", () => {
    const r = parseCoachApplication({ ...good, name: "  Alex   Smith ", why: "line one\n\nline  two " })
    expect(r).toMatchObject({ kind: "application", value: { name: "Alex Smith", why: "line one line two" } })
  })

  it("refuses an application whose box was not ticked (no wording id)", () => {
    const rest: Record<string, unknown> = { ...good }
    delete rest.consent
    expect(parseCoachApplication(rest)).toBeNull()
    expect(parseCoachApplication({ ...good, consent: "" })).toBeNull()
  })

  it("refuses a wording id that is not the one on the page", () => {
    expect(parseCoachApplication({ ...good, consent: "coach-v0" })).toBeNull()
    expect(parseCoachApplication({ ...good, consent: true })).toBeNull()
  })

  it("refuses an application without his own 18+ tick", () => {
    for (const adult of [undefined, false, "true", 1]) {
      expect(parseCoachApplication({ ...good, adult }), String(adult)).toBeNull()
    }
  })

  it("never takes an email from the body (the route uses the account's)", () => {
    const r = parseCoachApplication({ ...good, email: "someone.else@example.com" })
    expect(JSON.stringify(r)).not.toContain("someone.else@example.com")
  })

  it("refuses an empty or too long name and why", () => {
    expect(parseCoachApplication({ ...good, name: "  " })).toBeNull()
    expect(parseCoachApplication({ ...good, name: "x".repeat(81) })).toBeNull()
    expect(parseCoachApplication({ ...good, why: "" })).toBeNull()
    expect(parseCoachApplication({ ...good, why: "x".repeat(501) })).toBeNull()
    expect(parseCoachApplication({ ...good, why: "x".repeat(500) })).not.toBeNull()
  })

  it("refuses something the quit page does not offer", () => {
    expect(parseCoachApplication({ ...good, quitting: "chocolate" })).toBeNull()
    expect(parseCoachApplication({ ...good, quitting: undefined })).toBeNull()
  })

  it("answers 'bot' for a filled trap field, whatever else the body holds", () => {
    expect(parseCoachApplication({ ...good, hp: "http://spam" })).toEqual({ kind: "bot" })
    expect(parseCoachApplication({ hp: "x" })).toEqual({ kind: "bot" })
  })

  it("refuses a body that is not an object", () => {
    for (const body of [null, "text", 4, [good]]) expect(parseCoachApplication(body)).toBeNull()
  })

  it("cuts out control characters", () => {
    const r = parseCoachApplication({ ...good, name: "Al\u0000ex" })
    expect(r).toMatchObject({ kind: "application", value: { name: "Alex" } })
  })
})

describe("the wording and the choices", () => {
  it("offers every addiction tile of the quit page, and only those", () => {
    expect([...COACH_QUIT_CHOICES].sort()).toEqual(Object.keys(add).sort())
  })

  it("has a wording the table accepts (20 to 600 characters) with an id like coach-v1", () => {
    expect(COACH_WORDING.length).toBeGreaterThanOrEqual(20)
    expect(COACH_WORDING.length).toBeLessThanOrEqual(600)
    expect(COACH_WORDING_ID).toMatch(/^coach-v[0-9]+$/)
  })

  it("says in the wording that health information is kept", () => {
    expect(COACH_WORDING).toMatch(/health information/i)
  })
})
