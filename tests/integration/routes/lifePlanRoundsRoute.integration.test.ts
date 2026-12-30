/**
 * OLD PLANS AND THE DRAFT OF THE NEXT ONE, through the real handlers and the real database (Plans/plan-rounds.md).
 */
import { describe, it, expect, vi } from "vitest"
import { randomUUID } from "node:crypto"
import { actAs, asOwner, asUser, newUser } from "@/tests/db/harness"
import { call } from "./call"
import * as nextRoute from "@/app/api/life-plan/next/route"
import * as roundsRoute from "@/app/api/life-plan/rounds/route"
import * as planRoute from "@/app/api/life-plan/route"
import { ensureLifePlan, applyLifePlanChanges, readLifePlan } from "@/src/db/lifePlanRepo"
import { planToRows, rowsToPlan } from "@/src/goals/lifePlanMapper"
import { diffPlanRows } from "@/src/goals/lifePlanDiff"
import { fullPlan } from "@/tests/support/fullLifePlan"
import type { PlanRows } from "@/src/db/lifePlanTypes"
import type { RoundSummary } from "@/src/goals/nextPlanService"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)

async function person(label: string) {
  const user = await newUser(label)
  actAs(user)
  const { id } = await ensureLifePlan(user.id)
  const minted = new Map<string, string>()
  const plan = fullPlan()
  const rows = planToRows(plan, { planId: id, userId: user.id, idFor: (l) => minted.get(l) ?? minted.set(l, randomUUID()).get(l)! })
  await applyLifePlanChanges(diffPlanRows(null, rows), 0, user.id)
  const now = async () => rowsToPlan((await readLifePlan(user.id))!.rows)!
  return { user, plan, now }
}
const NEXT = "/api/life-plan/next"
const ROUNDS = "/api/life-plan/rounds"
const answer = (answers: unknown) => call(nextRoute.PATCH, NEXT, { method: "PATCH", body: { answers } })
const start = (changeId: string) => call<{ started?: boolean; error?: string }>(nextRoute.POST, NEXT, { method: "POST", body: { changeId } })
const draftNow = async () => (await call<{ draft: Record<string, unknown> }>(nextRoute.GET, NEXT)).body.draft
const list = async () => (await call<{ rounds: RoundSummary[] }>(roundsRoute.GET, ROUNDS)).body.rounds
const ready = { outcome: "did", sentence: "The next season", lookBack: "It went well" }

describe("the draft (savePlanDraft)", () => {
  it("merges answers from two devices and leaves the plan as it is", async () => {
    const { now } = await person("next-draft")
    const before = await now()
    await answer({ sentence: "A", why: "B" })
    await answer({ sentence: "C", scope: "whole" })
    expect(await draftNow()).toEqual({ sentence: "C", why: "B", scope: "whole" })
    expect(await now()).toEqual(before)
  })

  it("refuses an answer to nothing", async () => {
    await person("next-draft-bad")
    expect((await answer({ nonsense: "x" })).status).toBe(422)
  })
})

describe("starting the next plan (startRound)", () => {
  it("keeps the whole old plan, opens the new season and clears the draft", async () => {
    const { now } = await person("next-start")
    const old = await now()
    await answer({ ...ready, [`goal:${old.goals[0].id}`]: "achieved" })
    const res = await start(randomUUID())
    expect(res.status, JSON.stringify(res.body)).toBe(200)

    const plan = await now()
    expect(plan.season?.sentence).toBe("The next season")
    expect(plan.goals[0].status).toBe("achieved")
    expect(await draftNow()).toEqual({})

    const [round] = await list()
    expect(round).toMatchObject({ scope: "season", outcome: "did", lookBack: "It went well" })
    const one = await call<{ rows: PlanRows }>(roundsRoute.GET, `${ROUNDS}?id=${round.id}`)
    expect(rowsToPlan(one.body.rows)).toEqual(old)
  })

  it("starts once when the same press is sent twice", async () => {
    const { now } = await person("next-twice")
    await answer(ready)
    const id = randomUUID()
    await start(id)
    const once = await now()
    expect((await start(id)).status).toBe(200)
    expect(await now()).toEqual(once)
    expect(await list()).toHaveLength(1)
  })

  it("changes nothing when an answer is missing", async () => {
    const { now } = await person("next-missing")
    const before = await now()
    await answer({ sentence: "No result given" })
    expect((await start(randomUUID())).status).toBe(422)
    expect(await now()).toEqual(before)
    expect(await list()).toEqual([])
  })
})

describe("earlier plans (keepRound, deleteRound)", () => {
  it("keeps a copy before a start over, once per press", async () => {
    const { now } = await person("rounds-keep")
    const changeId = randomUUID()
    for (let i = 0; i < 2; i++) await call(roundsRoute.POST, ROUNDS, { method: "POST", body: { changeId } })
    const rounds = await list()
    expect(rounds.map((r) => r.scope)).toEqual(["start_over"])
    const one = await call<{ rows: PlanRows }>(roundsRoute.GET, `${ROUNDS}?id=${rounds[0].id}`)
    expect(rowsToPlan(one.body.rows)).toEqual(await now())
  })

  it("deletes only the one asked for, and only its owner's", async () => {
    const a = await person("rounds-del")
    await call(roundsRoute.POST, ROUNDS, { method: "POST", body: { changeId: randomUUID() } })
    await call(roundsRoute.POST, ROUNDS, { method: "POST", body: { changeId: randomUUID() } })
    const [first] = await list()
    const b = await person("rounds-del-other")
    expect((await call(roundsRoute.GET, `${ROUNDS}?id=${first.id}`)).status).toBe(404)
    await call(roundsRoute.DELETE, `${ROUNDS}?id=${first.id}`, { method: "DELETE" })
    actAs(a.user)
    expect(await list()).toHaveLength(2)
    await call(roundsRoute.DELETE, `${ROUNDS}?id=${first.id}`, { method: "DELETE" })
    expect((await list()).map((r) => r.id)).not.toContain(first.id)
    expect(await list()).toHaveLength(1)
    expect(b.user.id).not.toBe(a.user.id)
  })

  it("cannot be made up or changed by a browser session", async () => {
    const { user } = await person("rounds-forge")
    await call(roundsRoute.POST, ROUNDS, { method: "POST", body: { changeId: randomUUID() } })
    const row = { user_id: user.id, plan_id: randomUUID(), change_id: randomUUID(), scope: "season", ended_on: "2026-12-30", plan: {} }
    expect((await user.client.from("life_plan_rounds").insert(row)).error).not.toBeNull()
    expect((await user.client.from("life_plan_rounds").update({ title: "x" }).eq("user_id", user.id)).error).not.toBeNull()
  })

  it("cannot be written for somebody else's plan", async () => {
    const a = await person("rounds-a")
    const planId = (await readLifePlan(a.user.id))!.rows.plan_id
    const b = await newUser("rounds-b")
    const said = await asUser(b.id, (q) =>
      q(`select private.life_plan_keep_round($1, $2, gen_random_uuid(), 'season', 'did', '', current_date)`, [a.user.id, planId]).then(() => "ran", (e: Error) => e.message))
    expect(said).toMatch(/Not your plan/)
    expect(await asOwner((q) => q(`select 1 from public.life_plan_rounds where user_id = $1`, [a.user.id]))).toEqual([])
  })
})

describe("asking whether a save landed", () => {
  it("names the ids the account applied, and not another", async () => {
    const { user } = await person("applied")
    const id = randomUUID()
    const stored = (await readLifePlan(user.id))!
    await applyLifePlanChanges({ plan_id: stored.rows.plan_id, plan: { version: 3 }, upsert: {}, remove: {}, replace: [] }, stored.revision, user.id, undefined, id)
    const res = await call<{ applied: string[] }>(planRoute.GET, `/api/life-plan?applied=${id},${randomUUID()}`)
    expect(res.body.applied).toEqual([id])
  })
})
