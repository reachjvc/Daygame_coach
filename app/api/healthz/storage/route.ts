import { NextResponse } from "next/server"

import { storageState } from "@/src/db/storageRepo"

/**
 * IS THE DATABASE RUNNING OUT OF ROOM? 200 when not, 503 when it is or when the
 * question failed.
 *
 * A daily job in the owner's private backup repository asks this and opens an
 * issue assigned to him on anything but 200, so the alarm reaches his phone.
 * Public on purpose, so it says one word and nothing else: no size, no error
 * text, no person.
 */
export const dynamic = "force-dynamic"

export async function GET() {
  const storage = await storageState()
  return NextResponse.json(
    { storage },
    { status: storage === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  )
}
