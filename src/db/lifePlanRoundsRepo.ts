/**
 * OLD PLANS AND THE DRAFT OF THE NEXT ONE (`life_plan_rounds`, `life_plan_drafts`; Plans/plan-rounds.md).
 *
 * An old plan is written only by the database's own functions, which copy the live plan themselves.
 * Every call takes the client the request was resolved to, so row security decides whose rows these are.
 */

import type { SupabaseClient } from "@supabase/supabase-js"
import type { PlanChanges, PlanRows } from "./lifePlanTypes"
import { readAllRows } from "./paging"
import { StalePlanError } from "./lifePlanRepo"
import type { NextScope, RoundOutcome, RoundSummary } from "@/src/goals/nextPlanService"

interface RoundRow {
  id: string
  scope: RoundSummary["scope"]
  outcome: RoundOutcome | null
  look_back: string
  title: string
  started_on: string | null
  ended_on: string
}
const SUMMARY = "id, scope, outcome, look_back, title, started_on, ended_on"
const summary = (r: RoundRow): RoundSummary => ({
  id: r.id, scope: r.scope, outcome: r.outcome, lookBack: r.look_back, title: r.title, startedOn: r.started_on, endedOn: r.ended_on,
})

/** Every old plan, newest first, without the plans themselves. */
export async function listRounds(userId: string, client: SupabaseClient): Promise<RoundSummary[]> {
  const rows = await readAllRows<RoundRow>("your earlier plans", (from, to) =>
    client.from("life_plan_rounds").select(SUMMARY).eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(from, to),
  )
  return rows.map(summary)
}

/** One old plan with everything it held, or null. */
export async function readRound(userId: string, id: string, client: SupabaseClient): Promise<{ round: RoundSummary; rows: PlanRows } | null> {
  const { data, error } = await client.from("life_plan_rounds").select(`${SUMMARY}, plan`).eq("user_id", userId).eq("id", id).maybeSingle()
  if (error) throw new Error(`Failed to read the earlier plan: ${error.message}`)
  if (!data) return null
  const row = data as unknown as RoundRow & { plan: PlanRows }
  return { round: summary(row), rows: row.plan }
}

export async function deleteRound(userId: string, id: string, client: SupabaseClient): Promise<void> {
  const { error } = await client.from("life_plan_rounds").delete().eq("user_id", userId).eq("id", id)
  if (error) throw new Error(`Failed to delete the earlier plan: ${error.message}`)
}

export async function readPlanDraft(userId: string, client: SupabaseClient): Promise<unknown> {
  const { data, error } = await client.from("life_plan_drafts").select("answers").eq("user_id", userId).maybeSingle()
  if (error) throw new Error(`Failed to read the draft: ${error.message}`)
  return (data as { answers: unknown } | null)?.answers ?? {}
}

/** Lay these answers over the draft; the others stay as they are. */
export async function savePlanDraft(patch: Record<string, string | string[] | null>, client: SupabaseClient): Promise<void> {
  const { error } = await client.rpc("save_life_plan_draft", { p_answers: patch })
  if (error) throw new Error(`Failed to save the draft: ${error.message}`)
}

/** Keep the plan as it is now, and change nothing. */
export async function keepRound(changeId: string, scope: "start_over", endedOn: string, client: SupabaseClient): Promise<void> {
  const { error } = await client.rpc("keep_life_plan_round", { p_change_id: changeId, p_scope: scope, p_ended_on: endedOn })
  if (error) throw new Error(`Failed to keep the plan: ${error.message}`)
}

export interface StartRound {
  changes: PlanChanges
  revision: number
  changeId: string
  scope: NextScope
  outcome: RoundOutcome
  lookBack: string
  endedOn: string
}

/** Keep the old plan, apply the next one and clear the draft, in one transaction. */
export async function startRound(userId: string, s: StartRound, client: SupabaseClient): Promise<number> {
  const upsert = Object.fromEntries(Object.entries(s.changes.upsert).map(([t, rows]) => [t, (rows ?? []).map((r) => ({ ...r, user_id: userId }))]))
  const { data, error } = await client.rpc("start_life_plan_round", {
    p_changes: { ...s.changes, upsert },
    p_expected_rev: s.revision,
    p_change_id: s.changeId,
    p_scope: s.scope,
    p_outcome: s.outcome,
    p_look_back: s.lookBack,
    p_ended_on: s.endedOn,
  })
  if (error) {
    if (error.code === "55000") throw new StalePlanError(s.revision)
    throw new Error(`Failed to start the next plan: ${error.message}`)
  }
  return data as number
}
