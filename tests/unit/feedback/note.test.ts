import { describe, expect, it } from "vitest"

import { cleanPath, deviceOfWidth, parseFeedback } from "@/src/feedback/note"

describe("parseFeedback", () => {
  it("keeps a kind and words", () => {
    expect(parseFeedback({ kind: "idea", body: " More tools ", path: "/quit" })).toMatchObject({ kind: "idea", body: "More tools", path: "/quit" })
  })
  it("refuses a note with no kind and no words", () => {
    expect(parseFeedback({ kind: "", body: "   ", path: "/quit" })).toBeNull()
  })
  it("drops a kind that is not one of the four", () => {
    expect(parseFeedback({ kind: "angry", body: "x" })?.kind).toBeNull()
  })
  it("keeps an email only when it looks like one", () => {
    expect(parseFeedback({ body: "x", email: "a@b.co" })?.email).toBe("a@b.co")
    expect(parseFeedback({ body: "x", email: "not an email" })?.email).toBeNull()
  })
  it("cuts the words at 2,000 characters", () => {
    expect(parseFeedback({ body: "a".repeat(2500) })?.body).toHaveLength(2000)
  })
  it("drops a tool name the column would refuse", () => {
    expect(parseFeedback({ body: "x", tool: "drop table" })?.tool).toBeNull()
  })
  it("refuses what is not an object", () => {
    expect(parseFeedback("hi")).toBeNull()
    expect(parseFeedback([1])).toBeNull()
  })
})

describe("cleanPath", () => {
  it("drops the query and the fragment", () => {
    expect(cleanPath("/quit?src=reel#x")).toBe("/quit")
  })
  it("falls back to / for anything that is not a path", () => {
    expect(cleanPath("https://evil.example")).toBe("/")
  })
})

describe("deviceOfWidth", () => {
  it("names the device by the screen's width", () => {
    expect([deviceOfWidth(390), deviceOfWidth(768), deviceOfWidth(1280), deviceOfWidth(null)]).toEqual(["phone", "tablet", "computer", null])
  })
})
