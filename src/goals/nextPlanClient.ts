/** The browser's side of `/api/life-plan/next` and `/api/life-plan/rounds`. Undefined always means "no answer", never "nothing there". */
import type { PlanRows } from "@/src/db/lifePlanTypes"
import type { NsPlan } from "./types"
import { rowsToPlan } from "./lifePlanMapper"
import { newNodeId } from "./lifePlanClient"
import { accountHeaders, planApiUrl, refusedForAccount } from "./planAccount"
import type { NextDraft, RoundSummary } from "./nextPlanService"

export type DraftPatch = Record<string, string | string[] | null>

async function ask<T>(account: string, path: string, init?: { method: string; body?: unknown; keepalive?: boolean }): Promise<{ ok: boolean; status: number; body: T & { error?: string } } | undefined> {
  try {
    const [route, query] = path.split("?")
    const url = planApiUrl(route!, account)
    const res = await fetch(query ? `${url}${url.includes("?") ? "&" : "?"}${query}` : url, {
      method: init?.method ?? "GET",
      headers: { ...accountHeaders(account), ...(init?.body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      keepalive: init?.keepalive,
    })
    if (refusedForAccount(res, account)) return undefined
    return { ok: res.ok, status: res.status, body: ((await res.json().catch(() => ({}))) ?? {}) as T & { error?: string } }
  } catch {
    return undefined
  }
}

export async function fetchNextPlan(account: string): Promise<{ plan: NsPlan | null; draft: NextDraft; today: string } | undefined> {
  const res = await ask<{ plan: PlanRows | null; draft: NextDraft; today: string }>(account, "/api/life-plan/next")
  if (!res?.ok) return undefined
  return { plan: res.body.plan ? rowsToPlan(res.body.plan) : null, draft: res.body.draft, today: res.body.today }
}

/** `refused`: the same answers will be refused again. */
export async function sendDraft(account: string, answers: DraftPatch, keepalive = false): Promise<"saved" | "failed" | "refused"> {
  const res = await ask(account, "/api/life-plan/next", { method: "PATCH", body: { answers }, keepalive })
  return res?.ok ? "saved" : res?.status === 422 ? "refused" : "failed"
}

export async function startNextPlan(account: string, changeId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const res = await ask(account, "/api/life-plan/next", { method: "POST", body: { changeId } })
  return res?.ok ? { ok: true } : { ok: false, reason: res?.body.error ?? "No connection. Your old plan is unchanged. Try again." }
}

export async function fetchRounds(account: string): Promise<RoundSummary[] | undefined> {
  const res = await ask<{ rounds: RoundSummary[] }>(account, "/api/life-plan/rounds")
  return res?.ok ? res.body.rounds : undefined
}

export async function fetchRound(account: string, id: string): Promise<{ round: RoundSummary; plan: NsPlan | null } | null | undefined> {
  const res = await ask<{ round: RoundSummary; rows: PlanRows }>(account, `/api/life-plan/rounds?id=${encodeURIComponent(id)}`)
  if (res?.status === 404) return null
  return res?.ok ? { round: res.body.round, plan: rowsToPlan(res.body.rows) } : undefined
}

export async function removeRound(account: string, id: string): Promise<boolean> {
  return !!(await ask(account, `/api/life-plan/rounds?id=${encodeURIComponent(id)}`, { method: "DELETE" }))?.ok
}

/** Keep the plan as it is now, before "start over" clears anything. */
export async function keepThisPlan(account: string): Promise<boolean> {
  return !!(await ask(account, "/api/life-plan/rounds", { method: "POST", body: { changeId: newNodeId() } }))?.ok
}
