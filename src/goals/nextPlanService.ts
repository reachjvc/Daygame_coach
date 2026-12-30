/**
 * YOUR NEXT PLAN (Plans/plan-rounds.md): the draft, and what "Start this plan" makes of it.
 *
 * The draft holds only ANSWERS, keyed by what they answer; the live plan is not touched while it is
 * written. An answer that is missing means "keep what the plan has". `applyNextPlan` lays the draft
 * over the plan as it stands at that moment, so an edit made to the plan meanwhile is kept.
 *
 * Pure: no network, no clock (the caller passes the day).
 */

import { z } from "zod"
import type { NsGoalStatus, NsPlan } from "./types"
import { ONE_ANSWERS } from "./data/northStarStart"
import { areaReview, setAnswer, setAreaReview, setGoalStatus, setNorthStar, startNewNorthStar, updateGoal } from "./northStarService"
import { isActive } from "./goalStatus"
import { writeSeasonOneThing } from "./seasonService"
import { MAX_BODY_LENGTH, addDays, DEFAULT_HORIZON_DAYS, dueOnProblem } from "./oneThingService"

export const ROUND_OUTCOMES = ["did", "partly", "no"] as const
export type RoundOutcome = (typeof ROUND_OUTCOMES)[number]
export const NEXT_SCOPES = ["season", "whole"] as const
export type NextScope = (typeof NEXT_SCOPES)[number]
export type GoalVerdict = "keep" | Exclude<NsGoalStatus, "active">
export const GOAL_VERDICTS = ["keep", "achieved", "paused", "dropped"] as const satisfies readonly GoalVerdict[]

export const LOOK_BACK_MAX = 5000
const LONG_MAX = 20000

/** Every key a draft may hold. Area and goal answers carry the part's own id after the colon. */
const KEY = /^(step|scope|outcome|lookBack|sentence|endsOn|why|areas|changing|star|(ten|now|goal|date):[\w.:-]{1,80})$/

export const isDraftKey = (key: string) => KEY.test(key)
/** An answer that is somebody's own writing, not a choice, a date or a list. */
export const isLongAnswer = (key: string) => /^(lookBack|sentence|why|star|(ten|now):.*)$/.test(key)

const value = z.union([z.string().max(LONG_MAX), z.array(z.string().max(80)).max(50)])
export type NextDraft = Record<string, string | string[]>

/** A few answers to lay over the draft; null takes one out. */
export const draftPatchSchema = z
  .record(z.string().regex(KEY), value.nullable())
  .refine((r) => Object.keys(r).length <= 500, "Too many answers at once")

/** What is stored, kept only where it still reads as a draft. */
export function readDraft(raw: unknown): NextDraft {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw as Record<string, unknown>).filter(([k, v]) => KEY.test(k) && value.safeParse(v).success),
  ) as NextDraft
}

/** `draft` with `patch` over it, as the account's own function does it. */
export function mergeDraft(draft: NextDraft, patch: Record<string, string | string[] | null>): NextDraft {
  const out: Record<string, string | string[] | null> = { ...draft, ...patch }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== null)) as NextDraft
}

export function text(draft: NextDraft, key: string): string | undefined {
  const v = draft[key]
  return typeof v === "string" ? v : undefined
}

export function outcomeOf(draft: NextDraft): RoundOutcome | null {
  const v = text(draft, "outcome")
  return ROUND_OUTCOMES.includes(v as RoundOutcome) ? (v as RoundOutcome) : null
}

export function scopeOf(draft: NextDraft): NextScope {
  return text(draft, "scope") === "whole" ? "whole" : "season"
}

export function verdictOf(draft: NextDraft, goalId: string): GoalVerdict {
  const v = text(draft, `goal:${goalId}`)
  return GOAL_VERDICTS.includes(v as GoalVerdict) ? (v as GoalVerdict) : "keep"
}

export function seasonAreasOf(draft: NextDraft, plan: NsPlan): string[] {
  const picked = draft.areas
  const ids = Array.isArray(picked) ? picked : plan.seasonAreaIds
  return ids.filter((id, i) => ids.indexOf(id) === i && plan.areas.some((a) => a.id === id))
}

/** The areas whose answers change, when the whole plan does. The others are kept as they are. */
export function changingAreasOf(draft: NextDraft, plan: NsPlan): NsPlan["areas"] {
  const picked = Array.isArray(draft.changing) ? draft.changing : []
  return plan.areas.filter((a) => picked.includes(a.id))
}

export type NextStep = { id: string; kind: "result" | "scope" | "season" | "why" | "areas" | "star" | "changing" | "review" } | { id: string; kind: "area"; areaId: string } | { id: string; kind: "goals"; goalIds: string[]; part: number; parts: number }

/** Goals shown on one phone screen. */
export const GOALS_PER_SCREEN = 3

/** The screens of the flow, one question each, for the answers so far. */
export function nextSteps(plan: NsPlan, draft: NextDraft, today: string): NextStep[] {
  const whole = scopeOf(draft) === "whole"
  const changing = whole ? changingAreasOf(draft, plan) : []
  const look = new Set(goalsToLookAt(plan, today).map((g) => g.id))
  const goals = plan.goals.filter((g) => look.has(g.id) || (isActive(g) && changing.some((a) => a.id === g.areaId)))
  const parts = Math.ceil(goals.length / GOALS_PER_SCREEN)
  const one = (kind: "result" | "scope" | "season" | "why" | "areas" | "star" | "changing" | "review"): NextStep => ({ id: kind, kind })
  return [
    one("result"),
    one("scope"),
    ...(whole ? [one("star"), one("changing"), ...changing.map((a): NextStep => ({ id: `area:${a.id}`, kind: "area", areaId: a.id }))] : []),
    ...Array.from({ length: parts }, (_, i): NextStep => ({
      id: `goals:${i + 1}`, kind: "goals", part: i + 1, parts, goalIds: goals.slice(i * GOALS_PER_SCREEN, (i + 1) * GOALS_PER_SCREEN).map((g) => g.id),
    })),
    one("season"),
    one("why"),
    one("areas"),
    one("review"),
  ]
}

export function defaultEnd(today: string): string {
  return addDays(today, DEFAULT_HORIZON_DAYS)
}

/** The goals to look at when only the season changes: the season's own, and every one past its date. */
export function goalsToLookAt(plan: NsPlan, today: string): NsPlan["goals"] {
  return plan.goals.filter((g) => isActive(g) && (g.servesOneThing || plan.seasonFocusId === g.id || (g.targetDate !== null && g.targetDate <= today)))
}

/** Why the draft cannot start yet, in words, or null. `at` is the screen that fixes it. */
export function whyNotStart(draft: NextDraft, today: string): { at: "result" | "season"; reason: string } | null {
  if (!outcomeOf(draft)) return { at: "result", reason: "Say how the last season went first." }
  const sentence = (text(draft, "sentence") ?? "").trim()
  if (!sentence) return { at: "season", reason: "Write what the next season is about." }
  if (sentence.length > MAX_BODY_LENGTH) return { at: "season", reason: `Keep the season under ${MAX_BODY_LENGTH} characters.` }
  const ends = text(draft, "endsOn")
  const problem = ends ? dueOnProblem(ends, today) : null
  return problem ? { at: "season", reason: problem } : null
}

export type NextPlan = { ok: true; plan: NsPlan } | { ok: false; reason: string }

/**
 * The next plan: the plan as it stands, with the draft's answers over it.
 *
 * Goals are answered BEFORE the season changes, so the season that ends keeps the goals it was about.
 * Nothing is removed: a goal gets a status, the old season and the old north star move to the plan's
 * own history, and the whole old plan is kept beside it by `start_life_plan_round`.
 */
export function applyNextPlan(plan: NsPlan, draft: NextDraft, today: string, now: string): NextPlan {
  const no = whyNotStart(draft, today)
  if (no) return { ok: false, reason: no.reason }

  let next = plan
  for (const goal of plan.goals) {
    const verdict = verdictOf(draft, goal.id)
    if (verdict !== "keep") next = setGoalStatus(next, goal.id, verdict, today, now)
    else {
      const date = text(draft, `date:${goal.id}`)
      if (date && isActive(goal) && dueOnProblem(date, today) === null) next = updateGoal(next, goal.id, { targetDate: date }, now)
    }
  }

  const written = writeSeasonOneThing(next, "start", text(draft, "sentence")!, text(draft, "endsOn") || undefined, today, defaultEnd(today), now)
  if (!written.ok) return written
  next = { ...written.plan, seasonAreaIds: seasonAreasOf(draft, plan) }
  const why = text(draft, "why")
  if (why !== undefined) next = setAnswer(next, ONE_ANSWERS.why, why, now)

  if (scopeOf(draft) === "whole") {
    const star = text(draft, "star")
    if (star !== undefined && star.trim() && star.trim() !== plan.northStar.trim()) next = setNorthStar(startNewNorthStar(next, today, now), star, now)
    for (const area of plan.areas) {
      const was = areaReview(plan, area.id)
      const ten = text(draft, `ten:${area.id}`)
      const snapshot = text(draft, `now:${area.id}`)
      if ((ten !== undefined && ten !== was.ten) || (snapshot !== undefined && snapshot !== was.snapshot)) {
        next = setAreaReview(next, area.id, { ten: ten ?? was.ten, snapshot: snapshot ?? was.snapshot }, now)
      }
    }
  }
  return { ok: true, plan: next }
}

/** An old plan as the list shows it. */
export interface RoundSummary {
  id: string
  scope: NextScope | "start_over"
  outcome: RoundOutcome | null
  lookBack: string
  title: string
  startedOn: string | null
  endedOn: string
}
