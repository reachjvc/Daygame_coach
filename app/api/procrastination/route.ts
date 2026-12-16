/**
 * PROCRASTINATION EXPLORATION (src/procrastination/procrastinationService.ts).
 *
 * GET: every mark of the signed-in person, and the Time Log task running now.
 * POST { id, reason }: save one mark. The server reads the running Time Log
 * task itself at that moment and stores a copy with the mark, so the task is
 * the account's, never a browser's guess. The same id again saves once.
 */

import { NextResponse } from "next/server"
import { requireAuth } from "@/src/db/auth"
import { addMark, MarkRefused, readMarks } from "@/src/db/procrastinationRepo"
import { readTimerState } from "@/src/db/timetrackRepo"
import { latestRunningTimer } from "@/src/timetrack/openingProof"
import { refuseCrossSite } from "@/src/audit/requestGuard"
import { isUuid } from "@/src/shared/ids"
import { cleanReason } from "@/src/procrastination/procrastinationService"

const NO_STORE = { "Cache-Control": "no-store" }

async function runningTask(userId: string) {
  const { timer } = latestRunningTimer(await readTimerState(userId), Date.now())
  return timer ? { entryId: timer.id, description: timer.description, project: timer.projectName, startedAt: timer.startedAt } : null
}

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if (!auth.success) return auth.response
  try {
    const [marks, running] = await Promise.all([readMarks(auth.userId), runningTask(auth.userId)])
    return NextResponse.json({ marks, running, now: new Date().toISOString() }, { headers: NO_STORE })
  } catch (error) {
    console.error("[procrastination] read failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Could not load your marks" }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth(req)
  if (!auth.success) return auth.response
  const crossSite = refuseCrossSite(req)
  if (crossSite) return crossSite
  const body = (await req.json().catch(() => null)) as { id?: unknown; reason?: unknown } | null
  if (!isUuid(body?.id)) return NextResponse.json({ error: "Missing mark id" }, { status: 400 })
  const cleaned = cleanReason(body?.reason)
  if ("error" in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 })
  try {
    const running = await runningTask(auth.userId)
    const task = running ? { entryId: running.entryId, description: running.description, project: running.project } : null
    const mark = await addMark(auth.userId, { id: body.id, reason: cleaned.reason, task })
    return NextResponse.json({ mark }, { headers: NO_STORE })
  } catch (error) {
    if (error instanceof MarkRefused) return NextResponse.json({ error: error.message }, { status: 400 })
    console.error("[procrastination] save failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Could not save the mark" }, { status: 500 })
  }
}
