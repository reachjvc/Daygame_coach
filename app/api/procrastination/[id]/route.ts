/** UNDO ONE PROCRASTINATION MARK. DELETE, no body. Gone already counts as undone. */

import { NextResponse } from "next/server"
import { requireAuth } from "@/src/db/auth"
import { deleteMark } from "@/src/db/procrastinationRepo"
import { refuseCrossSite } from "@/src/audit/requestGuard"
import { isUuid } from "@/src/shared/ids"

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req)
  if (!auth.success) return auth.response
  const crossSite = refuseCrossSite(req, { body: false })
  if (crossSite) return crossSite
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "No such mark" }, { status: 400 })
  try {
    const removed = await deleteMark(auth.userId, id)
    return NextResponse.json({ removed })
  } catch (error) {
    console.error("[procrastination] undo failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Could not undo the mark" }, { status: 500 })
  }
}
