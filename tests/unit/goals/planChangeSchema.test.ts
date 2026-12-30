import { describe, it, expect } from "vitest"
import { parsePlanSave } from "@/src/goals/planChangeSchema"
import { uuid } from "../../support/fakePlanServer"

const body = (changes: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => ({
  changes: { plan_id: uuid(), plan: {}, upsert: {}, remove: {}, replace: [], ...changes },
  revision: 3,
  ...extra,
})

describe("the plan save, as the server accepts it", () => {
  it("accepts what the diff makes, and a change id", () => {
    const parsed = parsePlanSave(body({ upsert: { goals: [{ id: uuid(), title: "Fine" }] } }, { changeId: uuid() }))
    expect(parsed.ok).toBe(true)
  })

  it("refuses the wrong shape with 400", () => {
    for (const bad of [null, {}, body({ plan_id: "not-a-uuid" }), body({ replace: ["areas"] }), body({ upsert: { not_a_table: [] } }), { ...body(), revision: -1 }, { ...body(), changeId: "x" }]) {
      const r = parsePlanSave(bad)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.refusal.status).toBe(400)
    }
  })

  it("names the field, the count and the cap for a text over its limit (422)", () => {
    const r = parsePlanSave(body({ upsert: { goals: [{ id: uuid(), title: "x".repeat(612) }] } }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.refusal).toMatchObject({ status: 422, field: "Goal title", count: 612, max: 500, error: "Goal title: 612 of 500 characters" })
  })

  it("bounds the arrays and JSON the database leaves open", () => {
    const tooMany = parsePlanSave(body({ upsert: { goals: [{ id: uuid(), asked: Array.from({ length: 201 }, () => "q") }] } }))
    expect(tooMany.ok).toBe(false)
    if (!tooMany.ok) expect(tooMany.refusal.status).toBe(422)
    const badDay = parsePlanSave(body({ upsert: { steps: [{ id: uuid(), days: [9] }] } }))
    expect(badDay.ok).toBe(false)
    const bigJson = parsePlanSave(body({ upsert: { goals: [{ id: uuid(), ladder: { x: "y".repeat(300_000) } }] } }))
    expect(bigJson.ok).toBe(false)
    expect(parsePlanSave(body({ upsert: { steps: [{ id: uuid(), days: [0, 1, 6] }] } })).ok).toBe(true)
  })

  it("refuses a save that carries more rows than any real plan", () => {
    const rows = Array.from({ length: 5001 }, () => ({ id: uuid() }))
    expect(parsePlanSave(body({ upsert: { goals: rows } })).ok).toBe(false)
  })
})
