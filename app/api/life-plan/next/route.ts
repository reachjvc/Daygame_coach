/**
 * THE NEXT PLAN, WHILE IT IS WRITTEN AND WHEN IT STARTS (Plans/plan-rounds.md).
 *
 *   GET    the plan as it stands (rows), the draft's answers, and today on the account's calendar.
 *   PATCH  `{ answers }`: a few answers laid over the draft. The live plan is not touched.
 *   POST   `{ changeId }`: start it. The draft is read from the account, never from the request; the old
 *          plan is kept whole in the same transaction. The same id sent twice starts it once.
 *
 * `?target=sandbox` acts on the copy space, as every plan route does.
 */

import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { requirePlanTarget } from "@/src/db/planSandbox"
import { readLifePlan, StalePlanError } from "@/src/db/lifePlanRepo"
import { readPlanDraft, savePlanDraft, startRound } from "@/src/db/lifePlanRoundsRepo"
import { getUserTimezone } from "@/src/db/settingsRepo"
import { getTodayInTimezone } from "@/src/shared/dateUtils"
import { diffPlanRows } from "@/src/goals/lifePlanDiff"
import { planToRows, rowsToPlan } from "@/src/goals/lifePlanMapper"
import { applyNextPlan, draftPatchSchema, LOOK_BACK_MAX, outcomeOf, readDraft, scopeOf, text } from "@/src/goals/nextPlanService"
import { findPlanBreach, limitMessage } from "@/src/goals/planLimits"

const NO_STORE = { "Cache-Control": "no-store" }

export async function GET(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response
  try {
    const [stored, draft, timezone] = await Promise.all([
      readLifePlan(auth.userId, auth.supabase),
      readPlanDraft(auth.userId, auth.supabase),
      getUserTimezone(auth.ownerId),
    ])
    return NextResponse.json({ plan: stored?.rows ?? null, draft: readDraft(draft), today: getTodayInTimezone(timezone) }, { headers: NO_STORE })
  } catch (error) {
    console.error("[life-plan/next] read failed", error)
    return NextResponse.json({ error: "Could not read your plan" }, { status: 500, headers: NO_STORE })
  }
}

export async function PATCH(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response
  const parsed = z.object({ answers: draftPatchSchema }).safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "That answer cannot be saved as it is" }, { status: 422 })
  try {
    await savePlanDraft(parsed.data.answers, auth.supabase)
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[life-plan/next] draft save failed", error)
    return NextResponse.json({ error: "Could not save your draft" }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response
  const parsed = z.object({ changeId: z.string().uuid() }).safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Send the start's own id" }, { status: 400 })
  const { changeId } = parsed.data

  try {
    const today = getTodayInTimezone(await getUserTimezone(auth.ownerId))
    // Twice: a save from another tab may land between the read and the start.
    for (let attempt = 0; ; attempt++) {
      const [stored, raw] = await Promise.all([readLifePlan(auth.userId, auth.supabase), readPlanDraft(auth.userId, auth.supabase)])
      const plan = stored ? rowsToPlan(stored.rows) : null
      if (!stored || !plan) return NextResponse.json({ error: "There is no plan to follow on from yet" }, { status: 409 })
      const draft = readDraft(raw)
      // The start landed before and its answer was lost: the draft is gone with it.
      if (Object.keys(draft).length === 0) {
        const { data } = await auth.supabase.from("life_plan_rounds").select("id").eq("user_id", auth.userId).eq("change_id", changeId).maybeSingle()
        if (data) return NextResponse.json({ started: true })
      }

      const next = applyNextPlan(plan, draft, today, new Date().toISOString())
      if (!next.ok) return NextResponse.json({ error: next.reason }, { status: 422 })
      const ids = new Map(stored.rows.nodes.map((n) => [n.local_id, n.id]))
      const idFor = (local: string) => ids.get(local) ?? ids.set(local, randomUUID()).get(local)!
      const changes = diffPlanRows(stored.rows, planToRows(next.plan, { planId: stored.rows.plan_id, userId: auth.userId, idFor }))
      const breach = findPlanBreach(changes)
      if (breach) return NextResponse.json({ error: limitMessage(breach) }, { status: 422 })
      try {
        await startRound(auth.userId, {
          changes, revision: stored.revision, changeId, scope: scopeOf(draft), outcome: outcomeOf(draft)!,
          lookBack: (text(draft, "lookBack") ?? "").slice(0, LOOK_BACK_MAX), endedOn: today,
        }, auth.supabase)
        return NextResponse.json({ started: true })
      } catch (error) {
        if (error instanceof StalePlanError && attempt === 0) continue
        throw error
      }
    }
  } catch (error) {
    console.error("[life-plan/next] start failed", error)
    return NextResponse.json({ error: "Your next plan did not start. Your old plan is unchanged. Try again." }, { status: 500 })
  }
}
