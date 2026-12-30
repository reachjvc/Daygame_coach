/**
 * A PLAN ACCOUNT IN MEMORY, THAT ANSWERS AS THE REAL ONE DOES, for the save engine's tests.
 *
 * One revision lock, a change id answered "done" the second time, rows kept as the mapper writes them.
 * The real function is proved against Postgres in tests/integration; this is what lets the engine's
 * paths (lost replies, a second device, a closed page) run in milliseconds.
 */
import type { PlanChanges, PlanRows } from "@/src/db/lifePlanTypes"
import type { LoadedPlan, SendResult } from "@/src/goals/lifePlanClient"
import { recordAfterPatch, type DayRecord } from "@/src/goals/lifePlanDayService"
import type { DayPatch } from "@/src/db/lifePlanDayTypes"
import type { DaySaveOutcome } from "@/src/goals/lifePlanDayClient"
import { planToRows, rowsToPlan } from "@/src/goals/lifePlanMapper"
import { applyChanges, pendingFromDiff } from "@/src/goals/planStore/pending"
import { newAccountPlan } from "@/src/goals/planStore/usePlanStore"
import type { NsPlan } from "@/src/goals/types"

let counter = 0
export const uuid = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`

export const noDays: DayRecord = { daily: {}, logged: {}, notes: {}, journal: {}, numbers: {} }

export function fakePlanServer(opts: { withPlan?: boolean } = {}) {
  const userId = uuid()
  let planId: string | null = opts.withPlan === false ? null : uuid()
  let rows: PlanRows | null = null
  let revision = 0
  const applied = new Set<string>()
  const minted = new Map<string, string>()
  const idFor = (l: string) => minted.get(l) ?? minted.set(l, uuid()).get(l)!
  if (planId) {
    rows = planToRows(newAccountPlan(), { planId, userId, idFor })
    revision = 1
  }
  let days: DayRecord = noDays
  const daySends: DayPatch[] = []
  const sends: Array<{ changeId: string; revision: number; kind: string }> = []
  const hooks = {
    /** Called with each send before it is judged. Return "drop" to apply it and lose the reply, "fail" to refuse as a network error. */
    beforeSend: null as null | ((changeId: string, n: number) => "drop" | "fail" | "limit" | "hold" | void | Promise<"drop" | "fail" | "limit" | void>),
    failReads: false,
    failDays: false,
    startRevision: 0,
  }
  let n = 0

  const server = {
    userId,
    get planId() {
      return planId
    },
    get rows() {
      return rows
    },
    get revision() {
      return revision
    },
    sends,
    hooks,
    plan(): NsPlan | null {
      return rows ? rowsToPlan(rows) : null
    },
    async fetchPlan(): Promise<LoadedPlan | undefined> {
      if (hooks.failReads) return undefined
      if (!rows || !planId) return { planId: null, plan: null, rows: null, revision: 0, ids: new Map() }
      const copy = JSON.parse(JSON.stringify(rows)) as PlanRows
      return { planId, plan: rowsToPlan(copy), rows: copy, revision, ids: new Map(copy.nodes.map((x) => [x.local_id, x.id])) }
    },
    async fetchDays() {
      return days
    },
    daySends,
    get days() {
      return days
    },
    async saveDay(patch: DayPatch): Promise<DaySaveOutcome> {
      if (hooks.failDays) return { ok: false, planBehind: false, message: "no connection" }
      daySends.push(patch)
      days = recordAfterPatch(days, patch)
      return { ok: true }
    },
    async startPlan() {
      if (hooks.failReads) return undefined
      if (!planId) {
        planId = uuid()
        rows = null
        revision = hooks.startRevision
        const empty = planToRows(newAccountPlan(), { planId, userId, idFor })
        for (const k of Object.keys(empty) as Array<keyof PlanRows>) if (Array.isArray(empty[k])) (empty as unknown as Record<string, unknown>)[k] = []
        rows = empty
      }
      return { id: planId, revision }
    },
    async send(changes: PlanChanges, quoted: number, changeId: string): Promise<SendResult> {
      n += 1
      const verdict = await hooks.beforeSend?.(changeId, n)
      sends.push({ changeId, revision: quoted, kind: verdict ?? "judge" })
      if (verdict === "fail") return { kind: "error", message: "no connection" }
      if (verdict === "limit") return { kind: "limit", message: "refused (401)" }
      if (!rows || changes.plan_id !== planId) return { kind: "limit", message: "No such plan" }
      if (applied.has(changeId)) return { kind: "ok", revision }
      if (quoted !== revision) return { kind: "stale" }
      rows = applyChanges(rows, changes, userId)
      revision += 1
      applied.add(changeId)
      if (verdict === "drop") return { kind: "error", message: "reply lost" }
      return { kind: "ok", revision }
    },
    /** Another device saves an edit made to the account's current plan. */
    otherDevice(edit: (plan: NsPlan) => NsPlan) {
      const current = rowsToPlan(rows!)!
      const ids = new Map(rows!.nodes.map((x) => [x.local_id, x.id]))
      const after = planToRows(edit(current), { planId: planId!, userId, idFor: (l) => ids.get(l) ?? ids.set(l, uuid()).get(l)! })
      const part = pendingFromDiff(rows, after)
      rows = applyChanges(rows, part.changes, userId)
      revision += 1
    },
    /** The account's plan is replaced by a new one (the copy space was reset). */
    replacePlan() {
      planId = uuid()
      const fresh = planToRows(newAccountPlan(), { planId, userId, idFor: (l) => `${l}-${planId}`.length > 0 ? uuid() : "" })
      rows = fresh
      revision = 1
      applied.clear()
    },
  }
  return server
}

export type FakePlanServer = ReturnType<typeof fakePlanServer>
