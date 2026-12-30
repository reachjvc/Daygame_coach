/**
 * THE PLAN SAVE ROUTE, THROUGH ITS REAL HANDLER: one shared shape, named limits (422), and a retried change id answered done.
 */
import { describe, it, expect, vi } from "vitest"
import { randomUUID } from "node:crypto"
import { actAs, newUser } from "@/tests/db/harness"
import { call } from "./call"
import * as route from "@/app/api/life-plan/route"
import { planToRows } from "@/src/goals/lifePlanMapper"
import { diffPlanRows } from "@/src/goals/lifePlanDiff"
import { fullPlan } from "@/tests/support/fullLifePlan"
import { updateGoal } from "@/src/goals/northStarService"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)

async function start(label: string) {
  const user = await newUser(label)
  actAs(user)
  const made = await call<{ id: string; revision: number }>(route.POST, "/api/life-plan", { method: "POST" })
  const minted = new Map<string, string>()
  const rows = (plan: ReturnType<typeof fullPlan>) =>
    planToRows(plan, { planId: made.body.id, userId: user.id, idFor: (l) => minted.get(l) ?? minted.set(l, randomUUID()).get(l)! })
  return { user, planId: made.body.id, rows }
}
const patch = (body: unknown) => call<{ revision?: number; error?: string; field?: string; count?: number; max?: number }>(route.PATCH, "/api/life-plan", { method: "PATCH", body })

describe("PATCH /api/life-plan", () => {
  it("answers a retried change id with the current revision, and a different one quoting the old revision with 409", async () => {
    const { rows } = await start("route-idem")
    const plan = fullPlan()
    const first = await patch({ changes: diffPlanRows(null, rows(plan)), revision: 0, changeId: randomUUID() })
    expect(first.status, JSON.stringify(first.body)).toBe(200)
    const edited = updateGoal(plan, plan.goals[0].id, { title: "Once" })
    const id = randomUUID()
    const change = diffPlanRows(rows(plan), rows(edited))
    expect((await patch({ changes: change, revision: 1, changeId: id })).body.revision).toBe(2)
    expect((await patch({ changes: change, revision: 1, changeId: id })).body.revision).toBe(2)
    expect((await patch({ changes: change, revision: 1, changeId: randomUUID() })).status).toBe(409)
  })

  it("names the field, the count and the cap for a text that is too long (422), and saves nothing", async () => {
    const { rows } = await start("route-422")
    const plan = fullPlan()
    await patch({ changes: diffPlanRows(null, rows(plan)), revision: 0 })
    const long = updateGoal(plan, plan.goals[0].id, { title: "x".repeat(612) })
    const res = await patch({ changes: diffPlanRows(rows(plan), rows(long)), revision: 1, changeId: randomUUID() })
    expect(res.status).toBe(422)
    expect(res.body).toMatchObject({ field: "Goal title", count: 612, max: 500, error: "Goal title: 612 of 500 characters" })
  })

  it("refuses a body of the wrong shape with 400", async () => {
    await start("route-400")
    expect((await patch({ changes: { plan_id: "nope" }, revision: 0 })).status).toBe(400)
    expect((await patch({})).status).toBe(400)
  })

  it("answers 422 for a save the database refuses for what it holds, and for a shape it refuses, so nobody retries them", async () => {
    const { rows, planId } = await start("route-422-db")
    const plan = fullPlan()
    await patch({ changes: diffPlanRows(null, rows(plan)), revision: 0 })
    // A second part under a local id the plan already uses: the unique key refuses it.
    const dupe = { id: randomUUID(), plan_id: planId, kind: "goal", local_id: rows(plan).nodes[0].local_id }
    const res = await patch({ changes: { plan_id: planId, plan: {}, remove: {}, replace: [], upsert: { nodes: [dupe] } }, revision: 1, changeId: randomUUID() })
    expect(res.status).toBe(422)
    const many = await patch({ changes: { plan_id: planId, plan: {}, remove: {}, replace: [], upsert: { goals: [{ id: randomUUID(), asked: Array.from({ length: 201 }, () => "q") }] } }, revision: 1 })
    expect(many.status).toBe(422)
  })
})
