// @vitest-environment jsdom
/** Answers of the next plan that wait in this browser (`src/goals/nextDraftUnsent.ts`). */
import { afterEach, describe, expect, it } from "vitest"
import { answersTaken, answersToSend, keepAnswers } from "@/src/goals/nextDraftUnsent"

afterEach(() => window.localStorage.clear())

describe("unsent answers of the next plan", () => {
  it("keeps the answers of two tabs", () => {
    keepAnswers("a", { sentence: "First tab" }, {})
    keepAnswers("a", { endsOn: "2027-04-01" }, {})
    expect(answersToSend("a", {})).toEqual({ sentence: "First tab", endsOn: "2027-04-01" })
  })

  it("comes back whole when one answer is too long to send", () => {
    keepAnswers("a", { star: "x".repeat(20_001), why: "Because" }, {})
    expect(answersToSend("a", {})).toMatchObject({ why: "Because" })
    expect((answersToSend("a", {}).star as string).length).toBe(20_001)
  })

  it("keeps an answer typed again while the first was on its way", () => {
    keepAnswers("a", { why: "One" }, {})
    keepAnswers("a", { why: "Two" }, {})
    answersTaken("a", { why: "One" })
    expect(answersToSend("a", { why: "One" })).toEqual({ why: "Two" })
  })

  it("keeps both texts when another device answered the same question", () => {
    keepAnswers("a", { why: "Here" }, { why: "Before" })
    expect(answersToSend("a", { why: "There" })).toEqual({ why: "There\n\nHere" })
  })

  it("leaves a newer choice from another device alone", () => {
    keepAnswers("a", { outcome: "no" }, { outcome: "partly" })
    expect(answersToSend("a", { outcome: "did" })).toEqual({})
    expect(window.localStorage.length).toBe(0)
  })
})
