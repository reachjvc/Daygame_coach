/** WHAT /api/quit/answers ACCEPTS AS A SAVE (src/quit/answers.ts). */
import { describe, expect, it } from "vitest"
import { ANSWERS_MAX_KEYS, parseSaveRequest, parseSignupRequest } from "@/src/quit/answers"

describe("parseSaveRequest", () => {
  it("accepts the page's keys with their stored strings, for a visitor or an account", () => {
    const answers = { qf4: '{"add":"nicotine"}', qfloc: '{"country":"DE"}' }
    const base = "2026-12-17T10:00:00.000Z"
    expect(parseSaveRequest({ answers, account: null, base: null })).toEqual({ answers, account: null, base: null })
    expect(parseSaveRequest({ answers, account: "u1", base })).toEqual({ answers, account: "u1", base })
  })

  it("refuses a key that is not the page's", () => {
    expect(parseSaveRequest({ answers: { "vice-blackbox-v1": "{}" }, account: null, base: null })).toBeNull()
  })

  it("refuses the save script's own keys", () => {
    for (const key of ["qfsync", "qfmode"]) {
      expect(parseSaveRequest({ answers: { [key]: "{}" }, account: null, base: null })).toBeNull()
    }
  })

  it("refuses a value that is not a string", () => {
    expect(parseSaveRequest({ answers: { qf4: { add: "nicotine" } }, account: null, base: null })).toBeNull()
  })

  it("refuses a body without an owner", () => {
    expect(parseSaveRequest({ answers: { qf4: "{}" }, base: null })).toBeNull()
  })

  it("refuses a body without the last save time it saw", () => {
    expect(parseSaveRequest({ answers: { qf4: "{}" }, account: null })).toBeNull()
  })

  it("refuses text the database cannot store", () => {
    expect(parseSaveRequest({ answers: { qf4: "a\u0000b" }, account: null, base: null })).toBeNull()
    expect(parseSaveRequest({ answers: { qf4: "a\ud800b" }, account: null, base: null })).toBeNull()
    expect(parseSaveRequest({ answers: { qf4: "😀" }, account: null, base: null })).not.toBeNull()
  })

  it("refuses more keys than the page could hold", () => {
    const answers = Object.fromEntries(Array.from({ length: ANSWERS_MAX_KEYS + 1 }, (_, i) => [`qf${i}`, ""]))
    expect(parseSaveRequest({ answers, account: null, base: null })).toBeNull()
  })
})

describe("parseSignupRequest", () => {
  const good = { email: "a@example.com", password: "Abcdefg1", answers: { qf4: "{}" }, timezone: "Europe/Copenhagen", consent: "site-v1" }

  it("accepts the quit sheet's sign-up", () => {
    expect(parseSignupRequest(good)).toEqual({ email: "a@example.com", password: "Abcdefg1", answers: { qf4: "{}" }, timezone: "Europe/Copenhagen" })
  })

  it("refuses a sign-up without the ticked box's wording", () => {
    expect(parseSignupRequest({ ...good, consent: undefined })).toBeNull()
    expect(parseSignupRequest({ ...good, consent: "quit-v1" })).toBeNull()
  })

  it("refuses an address that is not an email", () => {
    expect(parseSignupRequest({ ...good, email: "not an email" })).toBeNull()
  })

  it("refuses answers the save would refuse", () => {
    expect(parseSignupRequest({ ...good, answers: { qfsync: "{}" } })).toBeNull()
  })
})
