/**
 * THE BROWSER'S SIDE OF `/api/life-plan`.
 *
 * A module rather than a hook or a component: screens such as `NorthStarFlow`
 * do not fetch directly; they go through a client module.
 * `lifePlanDayClient` next door works the same way. (`planSnapshotClient` did
 * too, and was deleted on 2026-09-24 with the mirror it served.)
 *
 * WHAT THIS FILE NEVER DOES IS GUESS. A read that fails returns `undefined` —
 * which is not `null`, and the difference is the whole safety design: `null`
 * means "the account has no plan", `undefined` means "nobody knows". Collapsing
 * the two is how a flaky request turns into an overwritten plan.
 */

import type { NsPlan } from "./types"
import type { PlanRows } from "@/src/db/lifePlanTypes"
import { planToRows, rowsToPlan } from "./lifePlanMapper"
import { diffPlanRows, nothingChanged, type PlanChanges } from "./lifePlanDiff"
import { claimKeepalive } from "./keepaliveBudget"
import { ACCOUNT_CHANGED_MESSAGE, accountHeaders, planApiUrl, refusedForAccount } from "./planAccount"

/**
 * A plan save goes `keepalive` when it fits the page's shared budget
 * (`keepaliveBudget.ts`: 64 KiB in total across the page's requests that
 * outlive it), so one sent as the page closes still lands; one that does not
 * fit (a first import) goes as a plain request, because `keepalive` over the
 * cap is refused outright. It is not split: a plan save is one locked step on
 * one revision, and two halves could land apart.
 */

export interface LoadedPlan {
  /** The plan row's id, when there is one. Null when the account has none. */
  planId: string | null
  plan: NsPlan | null
  /** The rows exactly as the account holds them: what the first save is compared with. */
  rows: PlanRows | null
  revision: number
  /** The node UUIDs already minted, keyed by the plan's own ids. */
  ids: Map<string, string>
  /** Of the saves asked about, the ones the account had applied. */
  applied?: string[]
}

/**
 * The account's plan, or `undefined` when it could not be read.
 *
 * Three outcomes and they are all different: a plan, no plan, or no answer.
 */
export async function fetchLifePlan(account: string, askApplied: string[] = []): Promise<LoadedPlan | undefined> {
  try {
    const url = planApiUrl("/api/life-plan", account)
    const asked = askApplied.length > 0 ? `${url}${url.includes("?") ? "&" : "?"}applied=${askApplied.join(",")}` : url
    const res = await fetch(asked, { headers: accountHeaders(account) })
    if (refusedForAccount(res, account) || !res.ok) return undefined
    const body = (await res.json()) as {
      plan: PlanRows | null
      revision?: number
      applied?: string[]
    }
    if (!body.plan) return { planId: null, plan: null, rows: null, revision: 0, ids: new Map() }

    return {
      planId: body.plan.plan_id,
      plan: rowsToPlan(body.plan),
      rows: body.plan,
      revision: body.revision ?? 0,
      // KEPT SO THE NEXT SAVE REUSES THEM. A node that keeps its UUID keeps its
      // ticks and its journal; re-minting deletes both, silently.
      ids: new Map(body.plan.nodes.map((n) => [n.local_id, n.id])),
      applied: body.applied ?? [],
    }
  } catch {
    return undefined
  }
}

/** Start a plan row for an account that has none. Undefined when it failed. */
export async function startLifePlan(account: string): Promise<{ id: string; revision: number } | undefined> {
  try {
    // Not `keepalive`: the save that fills the row comes after this answer, and
    // a page that has gone never sends it. An empty row is filled from this
    // browser's copy on the next visit (`decideOnLoad`), so nothing is lost.
    const res = await fetch(planApiUrl("/api/life-plan", account), { method: "POST", headers: accountHeaders(account) })
    if (refusedForAccount(res, account) || !res.ok) return undefined
    return (await res.json()) as { id: string; revision: number }
  } catch {
    return undefined
  }
}

/**
 * A node's UUID.
 *
 * UUID-SHAPED, because the column is `UUID` and the database refuses anything
 * else. The flow's own `newRunId` next door returns eight characters, which is
 * right for a run id and would have failed every single insert here.
 *
 * The fallback is v4-shaped rather than random text for the same reason: a
 * browser without `crypto.randomUUID` still has to produce something the column
 * will accept.
 */
export function newNodeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  const hex = (n: number) =>
    Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("")
  const variant = "89ab"[Math.floor(Math.random() * 4)]
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`
}

export type SaveOutcome =
  /** `rows`: what the account now holds, for the next save to compare with. */
  | { ok: true; revision: number; ids: Map<string, string>; rows?: PlanRows }
  /** Somebody else's device saved first. Never merged, always reported. */
  | { ok: false; stale: true }
  /**
   * `limit` is set when the same save can never succeed (the server named a
   * text over its cap with 422, or the plan itself is refused): the page says
   * why and waits for an edit instead of retrying.
   */
  | { ok: false; stale: false; message: string; limit?: true }

/**
 * Send only what changed since the account last accepted the plan.
 *
 * `before` is the ROWS the account holds (as read, then as last accepted),
 * null when nothing is known to be there; `lifePlanDiff.ts` says why rows and
 * not a plan. Nothing changed means nothing is sent and the revision stays: a
 * tick or a journal line makes a new plan object, and sending it anyway made
 * every other device stale for nothing.
 */
export async function saveLifePlanChanges(
  before: PlanRows | null,
  after: NsPlan,
  planId: string,
  revision: number,
  ids: Map<string, string>,
  newId: () => string,
  /** The account the page was opened for (`src/goals/planAccount.ts`). */
  account: string,
  /** This save's own id, so a page that never got the reply can ask later whether it landed. */
  changeId?: string,
): Promise<SaveOutcome> {
  let changes: PlanChanges
  let rows: PlanRows
  try {
    const context = {
      planId,
      userId: "",
      idFor: (localId: string) => {
        const had = ids.get(localId)
        if (had) return had
        const made = newId()
        ids.set(localId, made)
        return made
      },
    }
    rows = planToRows(after, context)
    changes = diffPlanRows(before, rows)
  } catch (error) {
    // The mapper refuses a plan whose parts share an id, naming the id.
    // The same plan would be refused again, so the page waits for an edit rather than retrying.
    return { ok: false, stale: false, message: error instanceof Error ? error.message : "This plan could not be saved.", limit: true }
  }
  if (nothingChanged(changes)) return { ok: true, revision, ids, rows: before ?? rows }

  try {
    const sent = JSON.stringify({ changes, revision, ...(changeId ? { changeId } : {}) })
    const release = claimKeepalive(new Blob([sent]).size)
    const res = await fetch(planApiUrl("/api/life-plan", account), {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...accountHeaders(account) },
      body: sent,
      keepalive: release !== null,
    }).finally(() => release?.())
    if (refusedForAccount(res, account)) return { ok: false, stale: false, message: ACCOUNT_CHANGED_MESSAGE }
    if (res.status === 409) return { ok: false, stale: true }
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      const message = body?.error ?? "The last change could not be saved."
      return res.status === 422 ? { ok: false, stale: false, message, limit: true } : { ok: false, stale: false, message }
    }
    const body = (await res.json()) as { revision: number }
    // This id had landed before, its reply lost, and another device saved since: the account holds more than `rows`.
    if (changeId && body.revision !== revision + 1) return { ok: false, stale: true }
    return { ok: true, revision: body.revision, ids, rows }
  } catch {
    return { ok: false, stale: false, message: "The last change could not be saved." }
  }
}


/** What one send of a prepared save came to. The engine (`planStore/`) decides what each means. */
export type SendResult =
  | { kind: "ok"; revision: number }
  /** The plan moved on since the revision quoted. Nothing was applied. */
  | { kind: "stale" }
  /** The same save can never succeed (a text over its cap, a refused shape): wait for an edit. */
  | { kind: "limit"; message: string }
  /** Network, timeout or server trouble: try again later. */
  | { kind: "error"; message: string }

/**
 * Send a save the engine prepared, with its own id, and say what came of it. No diffing: the engine
 * owns the changes. `keepalive` is used whenever the page's shared budget has room, so a save sent
 * as the page closes still lands.
 */
export async function sendPlanChanges(
  changes: PlanChanges,
  revision: number,
  changeId: string,
  account: string,
): Promise<SendResult> {
  try {
    const sent = JSON.stringify({ changes, revision, changeId })
    const release = claimKeepalive(new Blob([sent]).size)
    const res = await fetch(planApiUrl("/api/life-plan", account), {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...accountHeaders(account) },
      body: sent,
      keepalive: release !== null,
    }).finally(() => release?.())
    if (refusedForAccount(res, account)) return { kind: "limit", message: ACCOUNT_CHANGED_MESSAGE }
    if (res.status === 409) return { kind: "stale" }
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      const message = body?.error ?? "The last change could not be saved."
      // 4xx other than a timeout or a rate limit will answer the same again.
      return res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429
        ? { kind: "limit", message }
        : { kind: "error", message }
    }
    const body = (await res.json()) as { revision: number }
    return { kind: "ok", revision: body.revision }
  } catch {
    return { kind: "error", message: "The last change could not be saved." }
  }
}
