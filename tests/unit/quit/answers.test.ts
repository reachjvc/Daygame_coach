/** WHAT /api/quit/answers ACCEPTS AS A SAVE (src/quit/answers.ts). */
import { describe, expect, it } from "vitest"
import { ANSWERS_MAX_KEYS, parseSaveRequest, readVisitorId } from "@/src/quit/answers"

describe("parseSaveRequest", () => {
  it("accepts the page's keys with their stored strings, for a visitor or an account", () => {
    const answers = { qf4: '{"add":"nicotine"}', qfloc: '{"country":"DE"}' }
    expect(parseSaveRequest({ answers, account: null })).toEqual({ answers, account: null })
    expect(parseSaveRequest({ answers, account: "u1" })).toEqual({ answers, account: "u1" })
  })

  it("refuses a key that is not the page's", () => {
    expect(parseSaveRequest({ answers: { "vice-blackbox-v1": "{}" }, account: null })).toBeNull()
  })

  it("refuses the save script's own bookkeeping", () => {
    expect(parseSaveRequest({ answers: { qfsync: "{}" }, account: null })).toBeNull()
  })

  it("refuses a value that is not a string", () => {
    expect(parseSaveRequest({ answers: { qf4: { add: "nicotine" } }, account: null })).toBeNull()
  })

  it("refuses a body without an owner", () => {
    expect(parseSaveRequest({ answers: { qf4: "{}" } })).toBeNull()
  })

  it("refuses more keys than the page could hold", () => {
    const answers = Object.fromEntries(Array.from({ length: ANSWERS_MAX_KEYS + 1 }, (_, i) => [`qf${i}`, ""]))
    expect(parseSaveRequest({ answers, account: null })).toBeNull()
  })
})

describe("readVisitorId", () => {
  it("reads an id the server could have set", () => {
    expect(readVisitorId("5F0C6A1E-2B3C-4D5E-8F90-123456789ABC")).toBe("5f0c6a1e-2b3c-4d5e-8f90-123456789abc")
  })

  it("ignores anything else", () => {
    expect(readVisitorId("'; drop table quit_answers")).toBeNull()
    expect(readVisitorId(undefined)).toBeNull()
  })
})
