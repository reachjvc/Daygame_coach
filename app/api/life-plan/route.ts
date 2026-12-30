/**
 * The Life Mastery plan, read and written.
 *
 * GET hands back the plan and the revision it was read at. PATCH sends only
 * what changed since then (`diffPlanRows`), quoting that revision, and a save
 * built on a stale one is REFUSED with 409 rather than merged — the page then
 * says so. Merging two devices' plans into a third thing neither person wrote
 * is the failure this exists to avoid.
 *
 * The day tables are not reachable from here; they get their own route.
 *
 * `?target=sandbox` acts on the signed-in account's hidden copy space instead
 * of the account itself (`src/db/planSandbox.ts`); no other value is accepted
 * and a user id never is.
 */

import { NextResponse } from "next/server"
import { requirePlanTarget } from "@/src/db/planSandbox"
import { applyLifePlanChanges, changesApplied, ensureLifePlan, PlanRefusedError, readLifePlan, StalePlanError } from "@/src/db/lifePlanRepo"
import { parsePlanSave } from "@/src/goals/planChangeSchema"
import type { PlanChanges } from "@/src/db/lifePlanTypes"
export async function GET(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response

  // `?applied=<id>,<id>`: which of these saves landed, for a page that never got the reply.
  const asked = (new URL(req.url).searchParams.get("applied") ?? "").split(",").filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 60)

  try {
    // Before the plan is read: a save that lands in between is then in the plan and not called applied, never the reverse.
    const applied = await changesApplied(auth.userId, asked, auth.supabase)
    const stored = await readLifePlan(auth.userId, auth.supabase)
    // Null is a real answer: a new account has no plan and the flow starts
    // empty. It is NOT an empty plan, because the two must stay tellable apart.
    return NextResponse.json(stored ? { plan: stored.rows, revision: stored.revision, ...(asked.length > 0 ? { applied } : {}) } : { plan: null })
  } catch (error) {
    console.error("[life-plan] read failed", error)
    return NextResponse.json({ error: "Could not read your plan" }, { status: 500 })
  }
}

/** Save only what changed. The database refuses any table outside the plan. */
export async function PATCH(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response

  const parsed = parsePlanSave(await req.json().catch(() => null))
  if (!parsed.ok) {
    const { status, ...rest } = parsed.refusal
    return NextResponse.json(rest, { status })
  }
  const { changes, revision: expected, changeId } = parsed.body

  try {
    const revision = await applyLifePlanChanges(changes as unknown as PlanChanges, expected, auth.userId, auth.supabase, changeId)
    return NextResponse.json({ revision })
  } catch (error) {
    if (error instanceof StalePlanError) {
      return NextResponse.json({ error: error.message, revision: error.revision }, { status: 409 })
    }
    if (error instanceof PlanRefusedError) {
      console.error("[life-plan] change refused", error.code, error.detail)
      return NextResponse.json({ error: "This change cannot be saved as it is. It needs a look.", code: error.code }, { status: 422 })
    }
    console.error("[life-plan] change save failed", error)
    return NextResponse.json({ error: "Could not save your plan" }, { status: 500 })
  }
}

/** Start a plan for an account that has none, so the flow has an id to save against. */
export async function POST(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response

  try {
    return NextResponse.json(await ensureLifePlan(auth.userId, auth.supabase))
  } catch (error) {
    console.error("[life-plan] start failed", error)
    return NextResponse.json({ error: "Could not start your plan" }, { status: 500 })
  }
}
