/**
 * WHAT IS RUNNING ON THE ACCOUNT, for the pages that are not the Time Log.
 *
 * Every signed-in page shows the running timer's name and clock (and the
 * browser tab says it), so it asks this one cheap question: the running
 * timers of the signed-in person, newest first, no history. It reads, never
 * writes. `{ readAt, timer }`, the same shape the Time Log's page hands its
 * tracker when it opens (`OpeningProof`).
 *
 * Who it answers: the signed-in person only (`requireAuth`, 401 otherwise), and
 * only their own rows (the client is theirs, so row security decides).
 */

import { NextResponse } from "next/server"
import { requireAuth } from "@/src/db/auth"
import { readTimerState } from "@/src/db/timetrackRepo"
import { latestRunningTimer } from "@/src/timetrack/openingProof"

export async function GET() {
  const auth = await requireAuth()
  if (!auth.success) return auth.response
  try {
    const readAt = Date.now()
    const answer = latestRunningTimer(await readTimerState(auth.userId), readAt)
    return NextResponse.json(answer, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("[timetrack running] failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Could not read the running timer" }, { status: 500 })
  }
}
