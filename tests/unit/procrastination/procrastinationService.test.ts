import { describe, expect, it } from "vitest"
import { cleanReason, tallyReasons, type ProcrastinationMark } from "@/src/procrastination/procrastinationService"

const mark = (reason: string, markedAt: string, id = `${reason}-${markedAt}`): ProcrastinationMark => ({ id, reason, markedAt, task: null })
const NOW = new Date("2026-12-16T12:00:00Z")

describe("tallying the reasons", () => {
  it("a reason tapped three times counts three", () => {
    const tallies = tallyReasons([mark("Phone", "2026-12-16T09:00:00Z"), mark("Phone", "2026-12-16T10:00:00Z"), mark("Phone", "2026-12-16T11:00:00Z")], NOW, "UTC")
    expect(tallies.map((t) => [t.reason, t.total])).toEqual([["Phone", 3]])
  })

  it("the same reason in other case or with a full stop is one reason", () => {
    const tallies = tallyReasons([mark("Phone", "2026-12-16T09:00:00Z"), mark("phone.", "2026-12-16T10:00:00Z")], NOW, "UTC")
    expect(tallies).toHaveLength(1)
    expect(tallies[0].total).toBe(2)
  })

  it("today counts only marks on today's date in the person's time zone", () => {
    // 23:30 UTC on the 15th is already the 16th in Copenhagen (UTC+1)
    const marks = [mark("Bored", "2026-12-15T23:30:00Z"), mark("Bored", "2026-12-15T22:30:00Z")]
    expect(tallyReasons(marks, NOW, "Europe/Copenhagen")[0].today).toBe(1)
    expect(tallyReasons(marks, NOW, "UTC")[0].today).toBe(0)
  })

  it("the most used reason comes first", () => {
    const tallies = tallyReasons([mark("Tired", "2026-12-16T11:00:00Z"), mark("Phone", "2026-12-16T09:00:00Z"), mark("Phone", "2026-12-16T10:00:00Z")], NOW, "UTC")
    expect(tallies.map((t) => t.reason)).toEqual(["Phone", "Tired"])
  })
})

describe("cleaning a typed reason", () => {
  it("collapses spaces and trims", () => {
    expect(cleanReason("  too   tired \n")).toEqual({ reason: "too tired" })
  })

  it("refuses an empty or punctuation-only reason", () => {
    expect(cleanReason("   ")).toHaveProperty("error")
    expect(cleanReason("...")).toHaveProperty("error")
  })

  it("refuses a reason over 200 characters", () => {
    expect(cleanReason("a".repeat(201))).toHaveProperty("error")
  })
})
