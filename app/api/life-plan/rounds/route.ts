/**
 * EARLIER PLANS (Plans/plan-rounds.md).
 *
 *   GET            the list, newest first; `?id=` one plan with everything it held.
 *   POST           `{ changeId }`: keep the plan as it is now. "Start over" calls this before it clears anything.
 *   DELETE `?id=`  delete one, for good. The page asks twice first.
 */

import { NextResponse } from "next/server"
import { z } from "zod"
import { requirePlanTarget } from "@/src/db/planSandbox"
import { deleteRound, keepRound, listRounds, readRound } from "@/src/db/lifePlanRoundsRepo"
import { getUserTimezone } from "@/src/db/settingsRepo"
import { getTodayInTimezone } from "@/src/shared/dateUtils"

const NO_STORE = { "Cache-Control": "no-store" }
const uuid = z.string().uuid()

export async function GET(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response
  const id = new URL(req.url).searchParams.get("id")
  if (id !== null && !uuid.safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404, headers: NO_STORE })
  try {
    if (id === null) return NextResponse.json({ rounds: await listRounds(auth.userId, auth.supabase) }, { headers: NO_STORE })
    const one = await readRound(auth.userId, id, auth.supabase)
    return one ? NextResponse.json(one, { headers: NO_STORE }) : NextResponse.json({ error: "Not found" }, { status: 404, headers: NO_STORE })
  } catch (error) {
    console.error("[life-plan/rounds] read failed", error)
    return NextResponse.json({ error: "Could not read your earlier plans" }, { status: 500, headers: NO_STORE })
  }
}

export async function POST(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response
  const parsed = z.object({ changeId: uuid }).safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Send the copy's own id" }, { status: 400 })
  try {
    await keepRound(parsed.data.changeId, "start_over", getTodayInTimezone(await getUserTimezone(auth.ownerId)), auth.supabase)
    return NextResponse.json({ kept: true })
  } catch (error) {
    console.error("[life-plan/rounds] keep failed", error)
    return NextResponse.json({ error: "Could not keep your plan" }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  const auth = await requirePlanTarget(req)
  if (!auth.success) return auth.response
  const id = uuid.safeParse(new URL(req.url).searchParams.get("id"))
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 })
  try {
    await deleteRound(auth.userId, id.data, auth.supabase)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    console.error("[life-plan/rounds] delete failed", error)
    return NextResponse.json({ error: "Could not delete it" }, { status: 500 })
  }
}
