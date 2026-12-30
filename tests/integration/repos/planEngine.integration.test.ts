/**
 * THE NEW SAVE FUNCTION, AGAINST A REAL POSTGRES (Plans/plan-in-steps.md, Phase 5.2 and 5.3).
 *
 *   - a change id the plan already applied is answered "done" with the current revision;
 *   - a row of another plan is refused;
 *   - a save that removes rows first writes a snapshot, the newest twenty stay, and old change ids are cleaned up;
 *   - a removed part is stamped, not deleted: its ticks, numbers and ratings stay, reads do not see it,
 *     and a new part may take its place;
 *   - a hard delete of a part that has history is refused, but resetting a whole plan still works;
 *   - the tables and policies the migration promised exist.
 */

import { describe, it, expect, vi } from "vitest"
import { randomUUID } from "node:crypto"
import { actAs, asOwner, asUser, newUser } from "@/tests/db/harness"
import { applyLifePlanChanges, ensureLifePlan, readLifePlan, StalePlanError, deleteLifePlan } from "@/src/db/lifePlanRepo"
import { readNodeIds, readDayRows } from "@/src/db/lifePlanDayRepo"
import { planToRows } from "@/src/goals/lifePlanMapper"
import { diffPlanRows } from "@/src/goals/lifePlanDiff"
import { addGoal, removeGoal, updateGoal } from "@/src/goals/northStarService"
import { fullPlan } from "@/tests/support/fullLifePlan"
import type { PlanChanges, PlanRows } from "@/src/db/lifePlanTypes"
import type { NsPlan } from "@/src/goals/types"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)

async function personWithPlan(label: string) {
  const user = await newUser(label)
  actAs(user)
  const { id: planId } = await ensureLifePlan(user.id)
  const minted = new Map<string, string>()
  const rows = (plan: NsPlan): PlanRows =>
    planToRows(plan, { planId, userId: user.id, idFor: (l) => minted.get(l) ?? minted.set(l, randomUUID()).get(l)! })
  const save = async (changes: PlanChanges, rev?: number, changeId?: string) => {
    const revision = rev ?? (await readLifePlan(user.id))!.revision
    return applyLifePlanChanges(changes, revision, user.id, undefined, changeId)
  }
  return { user, planId, rows, minted, save }
}

const count = (sql: string, ...args: unknown[]) => asOwner(async (q) => Number((await q(sql, args))[0]!.n))

describe("a change id answers done", () => {
  it("a retry of a save that landed is answered with the current revision and applies nothing twice", async () => {
    const { user, rows, save } = await personWithPlan("engine-idem")
    const plan = fullPlan()
    await save(diffPlanRows(null, rows(plan)), 0)
    const goal = plan.goals[0]
    const a = updateGoal(plan, goal.id, { title: "Change A" })
    const idA = randomUUID()
    const first = await save(diffPlanRows(rows(plan), rows(a)), 1, idA)
    expect(first).toBe(2)

    // Somebody else's later save, on the same goal.
    const b = updateGoal(a, goal.id, { title: "Change B" })
    expect(await save(diffPlanRows(rows(a), rows(b)), 2, randomUUID())).toBe(3)

    // The reply to A was lost; A is sent again quoting the revision it was built on.
    expect(await save(diffPlanRows(rows(plan), rows(a)), 1, idA)).toBe(3)
    const stored = await readLifePlan(user.id)
    expect(stored!.revision).toBe(3)
    expect(stored!.rows.goals.find((g) => g.title.startsWith("Change"))?.title).toBe("Change B")

    // A different save quoting the old revision is still refused.
    await expect(save(diffPlanRows(rows(plan), rows(a)), 1, randomUUID())).rejects.toBeInstanceOf(StalePlanError)
    // And a save with no id behaves as before.
    await expect(save(diffPlanRows(rows(plan), rows(a)), 1)).rejects.toBeInstanceOf(StalePlanError)
  })

  it("a change id is not another account's", async () => {
    const a = await personWithPlan("engine-idem-a")
    const b = await personWithPlan("engine-idem-b")
    const id = randomUUID()
    const plan = fullPlan()
    actAs(a.user)
    await a.save(diffPlanRows(null, a.rows(plan)), 0, id)
    actAs(b.user)
    // The same id from another account is a fresh change there: it applies.
    expect(await b.save(diffPlanRows(null, b.rows(plan)), 0, id)).toBe(1)
  })

  it("ids older than seven days are removed when the next save lands", async () => {
    const { user, rows, save } = await personWithPlan("engine-idem-old")
    await save(diffPlanRows(null, rows(fullPlan())), 0, randomUUID())
    await asOwner((q) => q(`update public.life_plan_applied_changes set applied_at = now() - interval '8 days' where user_id = $1`, [user.id]))
    expect(await count(`select count(*) n from public.life_plan_applied_changes where user_id = $1`, user.id)).toBe(1)
    await save({ plan_id: (await readLifePlan(user.id))!.rows.plan_id, plan: {}, upsert: {}, remove: {}, replace: [] }, 1, randomUUID())
    expect(await count(`select count(*) n from public.life_plan_applied_changes where user_id = $1`, user.id)).toBe(1)
  })

  it("no more than the newest five hundred ids are kept", async () => {
    const { user, rows, save } = await personWithPlan("engine-idem-many")
    await asOwner((q) => q(`insert into public.life_plan_applied_changes (user_id, change_id, applied_at) select $1, gen_random_uuid(), now() - interval '1 hour' from generate_series(1, 505)`, [user.id]))
    await save(diffPlanRows(null, rows(fullPlan())), 0, randomUUID())
    expect(await count(`select count(*) n from public.life_plan_applied_changes where user_id = $1`, user.id)).toBe(500)
  })
})

describe("a row of another plan is refused", () => {
  it("an upserted row whose plan_id is not the locked plan", async () => {
    const { user, rows, save } = await personWithPlan("engine-scope")
    const plan = fullPlan()
    await save(diffPlanRows(null, rows(plan)), 0)
    const changes = diffPlanRows(rows(plan), rows(updateGoal(plan, plan.goals[0].id, { title: "x" })))
    changes.upsert.goals = changes.upsert.goals!.map((g) => ({ ...g, plan_id: randomUUID() }))
    await expect(save(changes, 1)).rejects.toMatchObject({ name: "PlanRefusedError", detail: expect.stringMatching(/another plan/) })
    expect((await readLifePlan(user.id))!.revision).toBe(1)
  })

  it("a child row whose parent is not in the plan", async () => {
    const a = await personWithPlan("engine-scope-child")
    const plan = fullPlan()
    actAs(a.user)
    await a.save(diffPlanRows(null, a.rows(plan)), 0)
    const stranger = await personWithPlan("engine-scope-stranger")
    await stranger.save(diffPlanRows(null, stranger.rows(fullPlan())), 0)
    const theirGoal = (await readLifePlan(stranger.user.id))!.rows.goals[0]
    actAs(a.user)
    const mine = (await readLifePlan(a.user.id))!
    const changes: PlanChanges = {
      plan_id: mine.rows.plan_id, plan: {}, remove: {}, replace: [],
      upsert: { goal_serves: [{ goal_id: theirGoal.id, area_id: mine.rows.areas[0].id }] },
    }
    await expect(a.save(changes, mine.revision)).rejects.toMatchObject({ name: "PlanRefusedError", detail: expect.stringMatching(/another plan/) })
    expect((await readLifePlan(a.user.id))!.revision).toBe(mine.revision)
  })
})

describe("a snapshot before a removal", () => {
  it("is written when rows are removed, holds the plan as it was, and is not written otherwise", async () => {
    const { user, rows, save } = await personWithPlan("engine-snap")
    const plan = fullPlan()
    await save(diffPlanRows(null, rows(plan)), 0)
    const snaps = () => asOwner((q) => q(`select reason, plan from public.life_plan_snapshots where user_id = $1 order by taken_at`, [user.id]))
    expect(await snaps()).toHaveLength(0)

    // A save that only edits writes none.
    const edited = updateGoal(plan, plan.goals[0].id, { title: "Edited, nothing removed" })
    await save(diffPlanRows(rows(plan), rows(edited)), 1)
    expect(await snaps()).toHaveLength(0)

    const goal = edited.goals.find((g) => g.checkpoints.length > 0) ?? edited.goals[0]
    const without = removeGoal(edited, goal.id)
    await save({ ...diffPlanRows(rows(edited), rows(without)), reason: "start_over" } as PlanChanges, 2)
    const taken = await snaps()
    expect(taken).toHaveLength(1)
    expect(taken[0]!.reason).toBe("start_over")
    const snap = taken[0]!.plan as { goals: Array<{ title: string; archived_at: null }>; revision: number }
    expect(snap.revision).toBe(3 - 1)
    expect(snap.goals.map((g) => g.title)).toContain(goal.title)
    // And the plan itself no longer has it.
    expect((await readLifePlan(user.id))!.rows.goals.map((g) => g.title)).not.toContain(goal.title)
  })

  it("stays, however old it gets", async () => {
    const { user, rows, save } = await personWithPlan("engine-snap-old")
    const plan = fullPlan()
    await save(diffPlanRows(null, rows(plan)), 0)
    await asOwner((q) => q(`insert into public.life_plan_snapshots (user_id, taken_at, reason, plan) values ($1, now() - interval '400 days', 'removal', '{}')`, [user.id]))
    await save(diffPlanRows(rows(plan), rows(removeGoal(plan, plan.goals[0].id))), 1)
    expect(await count(`select count(*) n from public.life_plan_snapshots where user_id = $1 and taken_at < now() - interval '30 days'`, user.id)).toBe(1)
  })
})

describe("a removed part is archived, and its history stays", () => {
  /** A day with a tick on one of the plan's steps and a rating on one of its areas. */
  async function withHistory(label: string) {
    const ctx = await personWithPlan(label)
    const plan = fullPlan()
    await ctx.save(diffPlanRows(null, ctx.rows(plan)), 0)
    const routine = plan.routines.find((r) => r.steps.length > 0)!
    const step = routine.steps[0]
    const area = plan.areas[0]
    const ids = await readNodeIds(ctx.user.id, ctx.planId)
    const stepId = ids.get(step.id)!
    const areaId = ids.get(area.id)!
    const [day] = await asOwner((q) =>
      q(`insert into public.life_plan_days (user_id, plan_id, on_date) values ($1, $2, '2026-01-05') returning id`, [ctx.user.id, ctx.planId]))
    await asOwner((q) => q(`insert into public.life_plan_day_ticks (user_id, day_id, node_id) values ($1, $2, $3)`, [ctx.user.id, day!.id, stepId]))
    await asOwner((q) => q(`insert into public.life_plan_day_ratings (user_id, day_id, area_id, rating) values ($1, $2, $3, 6)`, [ctx.user.id, day!.id, areaId]))
    return { ...ctx, plan, routine, step, area, stepId, areaId, dayId: day!.id as string }
  }

  it("removing a step keeps its tick; the plan and the day reads no longer see the step", async () => {
    const h = await withHistory("engine-keep-step")
    const without: NsPlan = { ...h.plan, routines: h.plan.routines.map((r) => (r === h.routine ? { ...r, steps: r.steps.filter((s) => s.id !== h.step.id) } : r)) }
    await h.save(diffPlanRows(h.rows(h.plan), h.rows(without)))

    expect(await count(`select count(*) n from public.life_plan_day_ticks where node_id = $1`, h.stepId)).toBe(1)
    expect(await count(`select count(*) n from public.life_plan_routine_steps where id = $1 and archived_at is not null`, h.stepId)).toBe(1)
    const stored = await readLifePlan(h.user.id)
    expect(stored!.rows.steps.map((s) => s.id)).not.toContain(h.stepId)
    expect(stored!.rows.nodes.map((n) => n.id)).not.toContain(h.stepId)
    const ids = await readNodeIds(h.user.id, h.planId)
    expect([...ids.values()]).not.toContain(h.stepId)
    // The day read still has the row; it is the mapping to the plan that leaves it out.
    expect((await readDayRows(h.user.id, h.planId)).ticks).toHaveLength(1)
  })

  it("removing an area keeps its rating", async () => {
    const h = await withHistory("engine-keep-area")
    const without: NsPlan = { ...h.plan, areas: h.plan.areas.filter((a) => a.id !== h.area.id) }
    await h.save(diffPlanRows(h.rows(h.plan), h.rows(without)))
    expect(await count(`select count(*) n from public.life_plan_day_ratings where area_id = $1`, h.areaId)).toBe(1)
    expect(await count(`select count(*) n from public.life_plan_areas where id = $1 and archived_at is not null`, h.areaId)).toBe(1)
    expect((await readLifePlan(h.user.id))!.rows.areas.map((a) => a.id)).not.toContain(h.areaId)
  })

  it("a removed goal takes its links with it but not its numbers, and a new goal may take its place", async () => {
    const h = await withHistory("engine-keep-goal")
    const goal = h.plan.goals[0]
    const ids = await readNodeIds(h.user.id, h.planId)
    const goalNode = ids.get(goal.id)!
    await asOwner((q) => q(`insert into public.life_plan_day_numbers (user_id, day_id, node_id, value) values ($1, $2, $3, 5)`, [h.user.id, h.dayId, goalNode]))
    const without = removeGoal(h.plan, goal.id)
    await h.save(diffPlanRows(h.rows(h.plan), h.rows(without)))
    expect(await count(`select count(*) n from public.life_plan_day_numbers where node_id = $1`, goalNode)).toBe(1)
    expect(await count(`select count(*) n from public.life_plan_goal_serves where goal_id = $1`, goalNode)).toBe(0)
    expect(await count(`select count(*) n from public.life_plan_goal_checkpoints where goal_id = $1`, goalNode)).toBe(0)

    // The same local id and position are free again: the archived node and row stepped aside.
    const again: NsPlan = { ...without, goals: [...without.goals, { ...goal, title: "Back again, new row" }] }
    const rowsAgain = h.rows(again)
    // A new row, as a new part would be: a new node id for the same local id.
    h.minted.set(goal.id, randomUUID())
    const fresh = h.rows(again)
    await h.save(diffPlanRows(h.rows(without), fresh))
    expect((await readLifePlan(h.user.id))!.rows.goals.map((g) => g.title)).toContain("Back again, new row")
    void rowsAgain
  })

  it("writing a removed part's own id again brings it back", async () => {
    const h = await withHistory("engine-unarchive")
    const goal = h.plan.goals[0]
    const without = removeGoal(h.plan, goal.id)
    await h.save(diffPlanRows(h.rows(h.plan), h.rows(without)))
    await h.save(diffPlanRows(null, h.rows(h.plan)))
    const stored = await readLifePlan(h.user.id)
    expect(stored!.rows.goals.map((g) => g.title)).toContain(goal.title)
    expect(await count(`select count(*) n from public.life_plan_goals where user_id = $1 and archived_at is not null`, h.user.id)).toBe(0)
  })

  it("a hard delete of a part that has history is refused", async () => {
    const h = await withHistory("engine-hard")
    await expect(asOwner((q) => q(`delete from public.life_plan_nodes where id = $1`, [h.stepId]))).rejects.toThrow(/life_plan_day_ticks_node_fk/)
    await expect(asOwner((q) => q(`delete from public.life_plan_nodes where id = $1`, [h.areaId]))).rejects.toThrow(/life_plan_day_ratings_area_fk/)
  })

  it("resetting the whole plan still removes it, history and all", async () => {
    const h = await withHistory("engine-reset")
    await deleteLifePlan(h.user.id)
    expect(await count(`select count(*) n from public.life_plan_day_ticks where user_id = $1`, h.user.id)).toBe(0)
    expect(await count(`select count(*) n from public.life_plan_day_ratings where user_id = $1`, h.user.id)).toBe(0)
    expect(await count(`select count(*) n from public.life_plan_nodes where user_id = $1`, h.user.id)).toBe(0)
  })
})

describe("what the migration promised", () => {
  it("every plan table with a user column has an index that starts with it", async () => {
    const missing = await asOwner((q) =>
      q(`select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
          join pg_attribute a on a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped
         where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'life\\_plan\\_%'
           and not exists (select 1 from pg_index i where i.indrelid = c.oid and i.indkey[0] = a.attnum)`))
    expect(missing.map((r) => r.t), "a plan table without an index on user_id").toEqual([])
  })

  it("every plan policy reads auth.uid() once, not per row", async () => {
    const bare = await asOwner((q) =>
      q(`select tablename, policyname from pg_policies where schemaname = 'public' and tablename like 'life\\_plan\\_%'
           and (qual ~ 'auth\\.uid\\(\\)' and qual !~ 'SELECT auth\\.uid' or with_check ~ 'auth\\.uid\\(\\)' and with_check !~ 'SELECT auth\\.uid')`))
    expect(bare).toEqual([])
  })

  it("the new tables keep one person's rows from another", async () => {
    const a = await newUser("engine-rls-a")
    const b = await newUser("engine-rls-b")
    await asOwner((q) => q(`insert into public.life_plan_snapshots (user_id, reason, plan) values ($1, 'removal', '{}')`, [a.id]))
    expect((await b.client.from("life_plan_snapshots").select("*")).data).toEqual([])
    expect((await a.client.from("life_plan_snapshots").select("*")).data).toHaveLength(1)
    const stolen = await b.client.from("life_plan_applied_changes").insert({ user_id: a.id, change_id: randomUUID() })
    expect(stolen.error).not.toBeNull()
  })
})

describe("how many snapshots", () => {
  it("one per ten minutes, always one before a start over, the newest twenty", async () => {
    const { user, rows, save, planId } = await personWithPlan("engine-snap-cap")
    let plan = fullPlan()
    for (let i = 0; i < 5; i++) plan = addGoal(plan, plan.areas[0].id, `Extra ${i}`)
    await save(diffPlanRows(null, rows(plan)), 0)
    const n = () => count(`select count(*) n from public.life_plan_snapshots where user_id = $1`, user.id)

    // Two removing saves a minute apart: one snapshot.
    const first = removeGoal(plan, plan.goals[0].id)
    await save(diffPlanRows(rows(plan), rows(first)))
    const second = removeGoal(first, first.goals[0].id)
    await save(diffPlanRows(rows(first), rows(second)))
    expect(await n()).toBe(1)

    // A start over is always kept.
    const reasoned = removeGoal(second, second.goals[0].id)
    await save({ ...diffPlanRows(rows(second), rows(reasoned)), reason: "start_over" } as PlanChanges)
    expect(await n()).toBe(2)

    // Never more than twenty.
    for (let i = 0; i < 25; i++) {
      await asOwner((q) => q(`insert into public.life_plan_snapshots (user_id, taken_at, reason, plan) values ($1, now() - ($2 || ' hours')::interval, 'removal', '{}')`, [user.id, String(i + 1)]))
    }
    const once = (await readLifePlan(user.id))!
    await save({ plan_id: planId, plan: {}, upsert: {}, remove: { goals: [] }, replace: [] }, once.revision)
    const last = removeGoal(reasoned, reasoned.goals[0].id)
    await save({ ...diffPlanRows(rows(reasoned), rows(last)), reason: "start_over" } as PlanChanges)
    expect(await n()).toBeLessThanOrEqual(20)
  })
})

describe("keeping mine on a part the other side removed", () => {
  it("writing the goal's row again brings its node back under its own local id", async () => {
    const { user, rows, save } = await personWithPlan("engine-restore")
    const plan = fullPlan()
    await save(diffPlanRows(null, rows(plan)), 0)
    const goal = plan.goals[0]
    await save(diffPlanRows(rows(plan), rows(removeGoal(plan, goal.id))))
    expect(await count(`select count(*) n from public.life_plan_nodes where user_id = $1 and archived_at is not null and local_id like $2`, user.id, `${goal.id}.x.%`)).toBe(1)
    await save(diffPlanRows(null, rows(plan)))
    const stored = (await readLifePlan(user.id))!
    expect(stored.rows.nodes.some((nd) => nd.local_id === goal.id)).toBe(true)
    expect(stored.rows.goals.some((g) => g.title === goal.title)).toBe(true)
  })
})

describe("who can reach what", () => {
  it("the helper functions cannot be called over the REST API, by the owner of the nodes or anyone", async () => {
    const a = await newUser("engine-rest-a")
    for (const fn of ["life_plan_drop_nodes", "life_plan_nodes_with_history", "life_plan_scope", "life_plan_snapshot", "life_plan_note_applied"]) {
      const res = await a.client.rpc(fn, { p_ids: [], p_always_keep: [] })
      expect(res.error, fn).not.toBeNull()
    }
    const viaPrivate = await a.client.schema("private" as never).rpc("life_plan_drop_nodes" as never, { p_ids: [], p_always_keep: [] } as never)
    expect(viaPrivate.error).not.toBeNull()
  })

  it("nothing a browser session holds can write the snapshot or change-id tables", async () => {
    const a = await newUser("engine-write")
    expect((await a.client.from("life_plan_snapshots").insert({ user_id: a.id, reason: "x", plan: {} })).error).not.toBeNull()
    expect((await a.client.from("life_plan_applied_changes").insert({ user_id: a.id, change_id: randomUUID() })).error).not.toBeNull()
    await asOwner((q) => q(`insert into public.life_plan_snapshots (user_id, reason, plan) values ($1, 'removal', '{}')`, [a.id]))
    expect((await a.client.from("life_plan_snapshots").update({ reason: "y" }).eq("user_id", a.id).select()).data ?? []).toEqual([])
    expect((await a.client.from("life_plan_snapshots").delete().eq("user_id", a.id).select()).data ?? []).toEqual([])
    expect((await a.client.from("life_plan_snapshots").select("*")).data).toHaveLength(1)
  })

  it("the bookkeeping writers refuse a caller who is not the person", async () => {
    const { user, planId } = await personWithPlan("engine-definer")
    void planId
    const other = await newUser("engine-definer-other")
    actAs(other)
    const res = await asUser(other.id, (q) => q(`select private.life_plan_snapshot($1, 'removal', '{}', true)`, [user.id]).then(() => "ran", (e: Error) => e.message))
    expect(res).toMatch(/Not your plan/)
  })
})
