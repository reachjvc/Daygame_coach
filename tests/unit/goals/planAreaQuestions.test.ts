import { describe, expect, it } from "vitest"
import { emptyNsPlan } from "@/src/goals/northStarService"
import { areaQuestionsOfPlan, asksOf, withAreaQuestions } from "@/src/goals/planSteps/planAreaQuestions"
import { withAreaCount } from "@/src/goals/data/northStar"

/** His note of 4 Dec, point 6: fewer questions per area, values later. */
describe("area questions", () => {
  it("asks all four when nothing is chosen", () => {
    expect(asksOf(areaQuestionsOfPlan(emptyNsPlan()))).toEqual(["why", "values", "who", "stops"])
  })
  it("keeps the choice as a plan answer", () => {
    expect(areaQuestionsOfPlan(withAreaQuestions(emptyNsPlan(), "q2"))).toBe("q2")
  })
  it("never asks for values on the two shorter sets", () => {
    expect(asksOf("q3")).not.toContain("values")
    expect(asksOf("q2")).not.toContain("values")
  })
  it("reads an unknown answer as all four", () => {
    const plan = emptyNsPlan()
    expect(areaQuestionsOfPlan({ answers: { ...plan.answers, "start:new:area-questions": "q9" } })).toBe("q4")
  })
})

describe("the area count in a line", () => {
  it("leaves the line as it was with twelve areas", () => {
    expect(withAreaCount("The twelve areas of life.", 12)).toBe("The twelve areas of life.")
  })
  it("says eight when the plan has eight", () => {
    expect(withAreaCount("The twelve areas of life.", 8)).toBe("The eight areas of life.")
  })
})
