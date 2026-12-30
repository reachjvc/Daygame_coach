/** What "Start this plan" makes of the draft (`src/goals/nextPlanService.ts`). */
import { describe, expect, it } from "vitest"
import { fullPlan } from "@/tests/support/fullLifePlan"
import { applyNextPlan, draftPatchSchema, mergeDraft, readDraft, whyNotStart, type NextDraft } from "@/src/goals/nextPlanService"
import { writeSeasonOneThing } from "@/src/goals/seasonService"

const TODAY = "2026-12-30"
const NOW = "2026-12-30T10:00:00.000Z"
const plan = (() => {
  const w = writeSeasonOneThing(fullPlan(), "start", "Old season", "2026-12-31", "2026-08-28", "2026-12-31", NOW)
  if (!w.ok) throw new Error(w.reason)
  return w.plan
})()
const draft: NextDraft = { outcome: "did", sentence: "New season", endsOn: "2027-03-31" }
const start = (d: NextDraft) => {
  const out = applyNextPlan(plan, d, TODAY, NOW)
  if (!out.ok) throw new Error(out.reason)
  return out.plan
}

describe("starting the next plan", () => {
  it("opens the new season and moves the old one to the past seasons", () => {
    const next = start(draft)
    expect(next.season).toMatchObject({ sentence: "New season", endsOn: "2027-03-31" })
    expect(next.pastSeasons.map((s) => s.sentence)).toContain("Old season")
  })

  it("keeps every goal, whatever is said about it", () => {
    const [a, b] = plan.goals
    const next = start({ ...draft, [`goal:${a.id}`]: "achieved", [`goal:${b.id}`]: "dropped" })
    expect(next.goals.map((g) => [g.id, g.title])).toEqual(plan.goals.map((g) => [g.id, g.title]))
    expect(next.goals.map((g) => g.status)).toEqual(["achieved", "dropped"])
  })

  it("leaves the north star and the areas alone when only the season changes", () => {
    const next = start({ ...draft, scope: "season", star: "Something else", [`ten:${plan.areas[0].id}`]: "Else" })
    expect(next.northStar).toBe(plan.northStar)
    expect(next.review).toEqual(plan.review)
  })

  it("keeps the old north star in its history when the whole plan changes", () => {
    const next = start({ ...draft, scope: "whole", star: "A new picture" })
    expect(next.northStar).toBe("A new picture")
    expect(next.pastNorthStars.map((s) => s.text)).toContain(plan.northStar)
  })

  it("does not start without how the last one went, or without a season", () => {
    expect(whyNotStart({ sentence: "x" }, TODAY)?.at).toBe("result")
    expect(whyNotStart({ outcome: "did", sentence: "  " }, TODAY)?.at).toBe("season")
    expect(whyNotStart({ ...draft, endsOn: "2020-01-01" }, TODAY)?.at).toBe("season")
  })
})

describe("the draft", () => {
  it("is merged answer by answer, and null takes one out", () => {
    expect(mergeDraft({ why: "a", star: "b" }, { why: null, lookBack: "c" })).toEqual({ star: "b", lookBack: "c" })
  })
  it("refuses a key it does not know, and never reads one back", () => {
    expect(draftPatchSchema.safeParse({ user_id: "x" }).success).toBe(false)
    expect(readDraft({ why: "a", user_id: "x" })).toEqual({ why: "a" })
  })
})
