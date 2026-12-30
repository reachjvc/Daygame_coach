/**
 * THE LIFE MASTERY PLAN, ON THE ACCOUNT.
 *
 * Every read and write of the 25 `life_plan_*` tables. Nothing outside this
 * file touches them, which is the same rule the rest of `src/db` lives by and
 * the reason the platform move (vision item 36) is a change to twelve files
 * rather than to the app.
 *
 * ----------------------------------------------------------------------------
 * EVERY READ IS PAGED. The day tables pass a thousand rows inside three years
 * and the plan tables can too — a plan with fifty goals, each with checkpoints,
 * obstacles and beliefs, is already several hundred nodes. Supabase
 * returns at most 1,000 rows per request and says NOTHING about the ones it
 * dropped: no error, no flag, just a shorter list. That has bitten this project
 * twice on real data. `readAllRows` orders by `id` so paging cannot skip a row.
 *
 * ----------------------------------------------------------------------------
 * THE SAVE IS ONE STATEMENT AND IT IS LOUD. `apply_life_plan_changes` is a
 * single transaction with a revision lock; a stale save raises 55000 and this file
 * turns that into a typed refusal the route can answer 409 with. NOTHING here
 * falls back to "save it anyway" — a silent merge of two devices' plans is how
 * somebody loses an evening's work without ever seeing an error.
 */

import type { SupabaseClient } from "@supabase/supabase-js"
import { createServerSupabaseClient } from "./supabase"
import { readAllRows } from "./paging"
import type { PlanChanges } from "./lifePlanTypes"
import type {
  AnswerRow,
  AreaRow,
  BeliefRow,
  CheckpointRow,
  ExperienceRow,
  FieldRow,
  GoalFeedRow,
  GoalRow,
  GoalServeRow,
  NodeRow,
  NorthStarRow,
  ObstacleRow,
  PlanRows,
  RoutineRow,
  RoutineServeRow,
  SplitDayRow,
  StepRow,
  StepServeRow,
  SeasonAreaRow,
  SeasonGoalRow,
  SeasonRow,
  ReviewRow,
  ReviewScoreRow,
  ReviewGoalRow,
  SubStepRow,
  ValueRow,
} from "./lifePlanTypes"

/** Tables whose removed rows are stamped `archived_at` instead of deleted. Reads leave the stamped ones out. */
const ARCHIVABLE = new Set([
  "life_plan_nodes",
  "life_plan_areas",
  "life_plan_goals",
  "life_plan_routines",
  "life_plan_routine_steps",
  "life_plan_values",
])

/** A plan as it came off the account, with the revision a save must quote. */
export interface StoredPlan {
  rows: PlanRows
  revision: number
}

/** A save refused because somebody else's device got there first. */
export class StalePlanError extends Error {
  readonly revision: number
  constructor(revision: number) {
    super("This plan changed on another device. Reload before saving again.")
    this.name = "StalePlanError"
    this.revision = revision
  }
}

/**
 * A save the database refuses for what it holds (a value out of range, a name taken, a row that is not this
 * plan's): the same save is refused again, so the route answers 422 and neither engine retries it for ever.
 * Postgres classes 22 (data), 23 (constraint) and 42501 (not allowed).
 */
export class PlanRefusedError extends Error {
  readonly code: string
  constructor(code: string, detail: string) {
    super(`Failed to save the plan: ${detail}`)
    this.name = "PlanRefusedError"
    this.code = code
    this.detail = detail
  }
  readonly detail: string
}

/** Postgres' code for the revision lock, raised by `apply_life_plan_changes`. */
const STALE = "55000"

/**
 * The plan row, making one if the account has none.
 *
 * Separate from reading the plan because the id is needed BEFORE the mapper can
 * run — the mapper stamps `plan_id` on every row it builds.
 */
export async function ensureLifePlan(userId: string, client?: SupabaseClient): Promise<{ id: string; revision: number; seq: number }> {
  const supabase = client ?? (await createServerSupabaseClient())

  const existing = await supabase
    .from("life_plans")
    .select("id, revision, seq")
    .eq("user_id", userId)
    .maybeSingle()
  if (existing.error) throw new Error(`Failed to read the plan: ${existing.error.message}`)
  if (existing.data) return existing.data as { id: string; revision: number; seq: number }

  const made = await supabase
    .from("life_plans")
    .insert({ user_id: userId })
    .select("id, revision, seq")
    .single()
  // A second tab racing this one hits the one-plan-per-user key. That is not a
  // failure: re-read and use theirs rather than reporting an error nobody can
  // act on.
  if (made.error) {
    const again = await supabase
      .from("life_plans")
      .select("id, revision, seq")
      .eq("user_id", userId)
      .maybeSingle()
    if (again.data) return again.data as { id: string; revision: number; seq: number }
    throw new Error(`Failed to start a plan: ${made.error.message}`)
  }
  return made.data as { id: string; revision: number; seq: number }
}

/**
 * Which plan is this person's, without reading the plan.
 *
 * The day route needs the id and nothing else, and `readLifePlan` below reads
 * twenty tables to get it. Null means the account has no plan — which the day
 * route answers with an empty record rather than by creating one, because a
 * GET must not write.
 *
 * Here rather than in `lifePlanDayRepo` so that `life_plans` keeps one owner.
 */
export async function findLifePlanId(userId: string, client?: SupabaseClient): Promise<string | null> {
  const supabase = client ?? (await createServerSupabaseClient())
  const { data, error } = await supabase
    .from("life_plans")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle()
  if (error) throw new Error(`Failed to find your plan: ${error.message}`)
  return (data as { id: string } | null)?.id ?? null
}

/**
 * True when the plan has something to do: one goal being worked on, or one routine step.
 * Never throws: on any error the page opens as it did before (North star). That is deliberate.
 */
export async function planIsInUse(userId: string, client?: SupabaseClient): Promise<boolean> {
  try {
    const supabase = client ?? (await createServerSupabaseClient())
    const goals = await supabase.from("life_plan_goals").select("id", { count: "exact", head: true })
      .eq("user_id", userId).eq("status", "active").is("archived_at", null)
    if (!goals.error && (goals.count ?? 0) > 0) return true
    const steps = await supabase.from("life_plan_routine_steps").select("id", { count: "exact", head: true })
      .eq("user_id", userId).is("archived_at", null)
    return !steps.error && (steps.count ?? 0) > 0
  } catch {
    return false
  }
}

/**
 * Everything the plan is made of, or null when the account has no plan yet.
 *
 * Null is a real answer and the caller must handle it — a new account starts
 * empty and that is not an error. Returning an empty plan here instead would
 * make "no plan" indistinguishable from "a plan that failed to load", and the
 * flow would then save the empty one over the real one.
 */
export async function readLifePlan(userId: string, client?: SupabaseClient): Promise<StoredPlan | null> {
  const supabase = client ?? (await createServerSupabaseClient())

  const plan = await supabase
    .from("life_plans")
    .select("id, revision, version, seq, updated_at")
    .eq("user_id", userId)
    .maybeSingle()
  if (plan.error) throw new Error(`Failed to read the plan: ${plan.error.message}`)
  if (!plan.data) return null

  const planId = plan.data.id as string
  /**
   * Read a table whole, a page at a time.
   *
   * `order` is explicit and never assumed to be `id`, because FOUR OF THESE
   * TABLES HAVE NO `id` COLUMN — a link row's key is the pair it joins, so
   * `life_plan_goal_feeds` is (goal_id, feeds_goal_id) and ordering it by `id`
   * asks for a column that does not exist. That is a 500 on the whole read, and
   * it is what happened the first time this route was driven in a browser.
   *
   * The ordering must also be UNIQUE, or paging is two reads of a moving table
   * and a row that ties can land in both pages while another lands in neither.
   */
  const all = <T>(table: string, on: "plan" | "node", order: string[]) =>
    readAllRows<T>(table, (from, to) => {
      const col = on === "plan" ? "plan_id" : "user_id"
      const val = on === "plan" ? planId : userId
      // A part removed by a save is stamped `archived_at`, not deleted (migration
      // 20261230150100). Reads never see it, so the plan is what it was when a removal deleted.
      const live = ARCHIVABLE.has(table)
      // Written as one chain per case rather than built up in a variable, so
      // the `.range()` is visible ON the chain to a reader.
      if (live) {
        return order.length === 2
          ? supabase.from(table).select("*").eq(col, val).is("archived_at", null).order(order[0]).order(order[1]).range(from, to)
          : supabase.from(table).select("*").eq(col, val).is("archived_at", null).order(order[0]).range(from, to)
      }
      return order.length === 2
        ? supabase.from(table).select("*").eq(col, val).order(order[0]).order(order[1]).range(from, to)
        : supabase.from(table).select("*").eq(col, val).order(order[0]).range(from, to)
    })

  // The child tables have no `plan_id` of their own — they hang off a goal, a
  // routine or a step — so they are read by owner and then narrowed to this
  // plan's parents below. One account has one plan, so this reads nothing extra
  // today; it is written this way so a second plan per account stays a
  // migration rather than a rewrite.
  const [
    nodes, north_stars, areas, goals, routines, steps, split_days,
    experiences, fields, sub_steps, values, answers,
    checkpoints, obstacles, beliefs,
    goal_feeds, goal_serves, routine_serves, step_serves,
    seasons, season_areas, season_goals,
    reviews, review_scores, review_goals,
  ] = await Promise.all([
    all<NodeRow>("life_plan_nodes", "plan", ["id"]),
    all<NorthStarRow>("life_plan_north_stars", "plan", ["id"]),
    all<AreaRow>("life_plan_areas", "plan", ["id"]),
    all<GoalRow>("life_plan_goals", "plan", ["id"]),
    all<RoutineRow>("life_plan_routines", "plan", ["id"]),
    all<StepRow>("life_plan_routine_steps", "node", ["id"]),
    all<SplitDayRow>("life_plan_routine_split_days", "node", ["id"]),
    all<ExperienceRow>("life_plan_experiences", "plan", ["id"]),
    all<FieldRow>("life_plan_fields", "plan", ["id"]),
    all<SubStepRow>("life_plan_sub_steps", "plan", ["id"]),
    all<ValueRow>("life_plan_values", "plan", ["id"]),
    all<AnswerRow>("life_plan_answers", "plan", ["id"]),
    all<CheckpointRow>("life_plan_goal_checkpoints", "node", ["id"]),
    all<ObstacleRow>("life_plan_goal_obstacles", "node", ["id"]),
    all<BeliefRow>("life_plan_goal_beliefs", "node", ["id"]),
    all<GoalFeedRow>("life_plan_goal_feeds", "node", ["goal_id", "feeds_goal_id"]),
    all<GoalServeRow>("life_plan_goal_serves", "node", ["goal_id", "area_id"]),
    all<RoutineServeRow>("life_plan_routine_serves", "node", ["routine_id", "area_id"]),
    all<StepServeRow>("life_plan_step_serves", "node", ["step_id", "goal_id"]),
    all<SeasonRow>("life_plan_seasons", "plan", ["id"]),
    all<SeasonAreaRow>("life_plan_season_areas", "node", ["season_id", "area_id"]),
    all<SeasonGoalRow>("life_plan_season_goals", "node", ["season_id", "goal_id"]),
    all<ReviewRow>("life_plan_reviews", "plan", ["id"]),
    all<ReviewScoreRow>("life_plan_review_scores", "node", ["review_id", "area_id"]),
    all<ReviewGoalRow>("life_plan_review_goals", "node", ["review_id", "goal_id"]),
  ])

  const goalIds = new Set(goals.map((g) => g.id))
  const routineIds = new Set(routines.map((r) => r.id))
  const stepIds = new Set(steps.filter((s) => routineIds.has(s.routine_id)).map((s) => s.id))
  const reviewIds = new Set(reviews.map((r) => r.id))
  const areaIds = new Set(areas.map((a) => a.id))

  return {
    revision: plan.data.revision as number,
    rows: {
      plan_id: planId,
      user_id: userId,
      version: plan.data.version as number,
      seq: plan.data.seq as number,
      updated_at: plan.data.updated_at as string,
      nodes,
      north_stars,
      areas,
      goals,
      checkpoints: checkpoints.filter((r) => goalIds.has(r.goal_id)),
      obstacles: obstacles.filter((r) => goalIds.has(r.goal_id)),
      beliefs: beliefs.filter((r) => goalIds.has(r.goal_id)),
      goal_feeds: goal_feeds.filter((r) => goalIds.has(r.goal_id)),
      goal_serves: goal_serves.filter((r) => goalIds.has(r.goal_id)),
      routines,
      routine_serves: routine_serves.filter((r) => routineIds.has(r.routine_id)),
      steps: steps.filter((r) => routineIds.has(r.routine_id)),
      split_days: split_days.filter((r) => routineIds.has(r.routine_id)),
      step_serves: step_serves.filter((r) => stepIds.has(r.step_id)),
      experiences,
      fields,
      sub_steps,
      values,
      answers,
      seasons,
      season_areas: season_areas.filter((r) => seasons.some((s) => s.id === r.season_id)),
      season_goals: season_goals.filter((r) => seasons.some((s) => s.id === r.season_id)),
      reviews,
      // A score or verdict of a removed part stays on the account as history; the live plan does not show it.
      review_scores: review_scores.filter((r) => reviewIds.has(r.review_id) && areaIds.has(r.area_id)),
      review_goals: review_goals.filter((r) => reviewIds.has(r.review_id) && goalIds.has(r.goal_id)),
    },
  }
}

/**
 * Save only what changed, quoting the revision it was built on.
 *
 * The changes come from `diffPlanRows`; `apply_life_plan_changes` writes the
 * rows named and removes only the rows named. Every written row carries the
 * signed-in owner, stamped here from the session rather than trusted from
 * whatever the browser sent.
 */
export async function applyLifePlanChanges(
  changes: PlanChanges,
  expectedRevision: number,
  userId: string,
  client?: SupabaseClient,
  /**
   * The save's own id. A save whose id the plan already applied answers with the
   * current revision instead of 409, so a retry after a lost reply is "done".
   */
  changeId?: string,
): Promise<number> {
  const supabase = client ?? (await createServerSupabaseClient())

  const upsert: Record<string, unknown[]> = {}
  for (const [table, rows] of Object.entries(changes.upsert)) {
    upsert[table] = (rows ?? []).map((row) => ({ ...row, user_id: userId }))
  }

  const args = { p_changes: { ...changes, upsert }, p_expected_rev: expectedRevision }
  let { data, error } = await supabase.rpc("apply_life_plan_changes", changeId ? { ...args, p_change_id: changeId } : args)
  // The database is updated after the app is: until then the function takes no id, and the save goes without one.
  if (error?.code === "PGRST202" && changeId) ({ data, error } = await supabase.rpc("apply_life_plan_changes", args))

  if (error) {
    if (error.code === STALE) throw new StalePlanError(expectedRevision)
    if (error.code && (error.code.startsWith("22") || error.code.startsWith("23") || error.code === "42501")) {
      throw new PlanRefusedError(error.code, error.message)
    }
    throw new Error(`Failed to save the plan: ${error.message}`)
  }
  if (typeof data !== "number") {
    throw new Error("The plan save returned no revision, so it cannot be trusted to have run.")
  }
  return data
}

/**
 * Remove the account's plan row. Every plan and day table hangs off it with
 * ON DELETE CASCADE, so the whole plan and every day go with it. Row security
 * lets a session delete only its own. Used for the copy space's reset; nothing
 * on a real account calls it.
 */
export async function deleteLifePlan(userId: string, client?: SupabaseClient): Promise<void> {
  const supabase = client ?? (await createServerSupabaseClient())
  const { error } = await supabase.from("life_plans").delete().eq("user_id", userId)
  if (error) throw new Error(`Failed to remove the plan: ${error.message}`)
}

/** Which of these saves the plan already applied: their replies may never have reached the page. Ids are kept 7 days. */
export async function changesApplied(userId: string, changeIds: string[], client: SupabaseClient): Promise<string[]> {
  if (changeIds.length === 0) return []
  const { data, error } = await client.from("life_plan_applied_changes").select("change_id").eq("user_id", userId).in("change_id", changeIds)
  if (error) throw new Error(`Failed to look up a save: ${error.message}`)
  return data.map((r) => r.change_id as string)
}
