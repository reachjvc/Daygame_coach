/**
 * MEANING, NOT SHAPE.
 *
 * `.claude/rules/generated-data.md` rule 3: a test that a quote is *about* the
 * vice it is filed under beats twenty tests that a field is non-empty. These
 * are the equivalents here — each one fires on a change that would leave every
 * other test green while quietly destroying the point of the feature.
 */

import { describe, it, expect } from "vitest"
import { familyFor } from "@/src/vice/data/blackbox"
import { emptyRecord, fileReport, startAttempt } from "@/src/vice/blackbox/blackboxStore"
import { stats, thoughtCosts } from "@/src/vice/blackboxService"

const TODAY = "2026-09-20"

describe("an ending the chart does not know", () => {
  it("resolves an unknown ending to something rather than crashing a chart", () => {
    expect(familyFor("nonsense" as never).id).toBe("other")
  })
})

describe("the numbers say what the screen claims they say", () => {
  /**
   * The headline claim of the cost list is that it ranks by what a thought
   * cost, not by how often it happened. This builds the case where those two
   * orders DISAGREE — one thought filed five times that never ended a run,
   * against one filed twice that ended two long ones — and asserts the
   * expensive one wins. Ranked by frequency, this test fails.
   */
  it("ranks a rare expensive thought above a frequent harmless one", () => {
    let r = emptyRecord()
    r = startAttempt(r, { viceId: "s", label: "Cigarettes", startedOn: "2026-01-01", startedBy: "", structure: [], acknowledgedRisk: false, today: TODAY })
    const long = r.attempts[0].id
    for (let i = 0; i < 5; i++) {
      r = fileReport(r, {
        attemptId: long, at: `2026-01-1${i}T20:00:00.000Z`, wentThrough: false,
        thought: "bad day", ending: "stress", closeness: 5,
        withWhom: "", where: "", factors: [], didInstead: "went for a walk",
      })
    }
    r = fileReport(r, {
      attemptId: long, at: "2026-04-01T20:00:00.000Z", wentThrough: true,
      thought: "I'm clearly fine now", ending: "fine", closeness: 8,
      withWhom: "", where: "", factors: [], didInstead: "",
    })

    const rows = thoughtCosts(r, TODAY)
    expect(rows[0].ending).toBe("fine")
    expect(rows[0].runsEnded).toBe(1)
    const stress = rows.find((x) => x.ending === "stress")!
    expect(stress.survived).toBe(5)
    expect(stress.runsEnded).toBe(0)
    expect(rows.indexOf(stress)).toBeGreaterThan(0)
  })

  /**
   * Rule 3 of the plan, as arithmetic, as changed on 2026-11-28 (Claude's pick for the owner): the slip day is not
   * a clean day, so the clean-day totals are one lower on the day of a slip and the screens say so. Runs and close
   * calls never fall.
   */
  it("when a run ends only the slip day leaves the clean-day numbers, and the other numbers hold", () => {
    let r = emptyRecord()
    r = startAttempt(r, { viceId: "s", label: "Cigarettes", startedOn: "2026-08-01", startedBy: "", structure: [], acknowledgedRisk: false, today: TODAY })
    const before = stats(r, TODAY)
    r = fileReport(r, {
      attemptId: r.attempts[0].id, at: `${TODAY}T22:00:00.000Z`, wentThrough: true,
      thought: "gave in", ending: "justone", closeness: 10,
      withWhom: "", where: "", factors: [], didInstead: "",
    })
    const after = stats(r, TODAY)

    // The slip day is not a clean day (the money leaves it out too), so the day count is one lower on the day of a slip.
    expect(after.totalCleanDays).toBe(before.totalCleanDays - 1)
    expect(after.longestDays).toBe(before.longestDays - 1)
    expect(after.runs).toBeGreaterThanOrEqual(before.runs)
    expect(after.closeCallsSurvived).toBeGreaterThanOrEqual(before.closeCallsSurvived)
  })

  /**
   * A close call must never read as a failure anywhere in the arithmetic. It is
   * the thing the tool most wants people to file, and the moment filing one
   * makes a number look worse, people stop.
   */
  it("filing a close call costs the record nothing", () => {
    let r = emptyRecord()
    r = startAttempt(r, { viceId: "s", label: "Cigarettes", startedOn: "2026-08-01", startedBy: "", structure: [], acknowledgedRisk: false, today: TODAY })
    const before = stats(r, TODAY)
    r = fileReport(r, {
      attemptId: r.attempts[0].id, at: `${TODAY}T22:00:00.000Z`, wentThrough: false,
      thought: "maybe I could moderate", ending: "fine", closeness: 7,
      withWhom: "Alone", where: "Home", factors: ["A good stretch beforehand"], didInstead: "Read the chart",
    })
    const after = stats(r, TODAY)

    expect(after.currentDays).toBe(before.currentDays)
    expect(after.totalCleanDays).toBe(before.totalCleanDays)
    expect(after.longestDays).toBe(before.longestDays)
    expect(after.closeCallsSurvived).toBe(before.closeCallsSurvived + 1)
  })
})
