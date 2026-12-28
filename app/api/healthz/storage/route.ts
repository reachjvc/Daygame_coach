import { NextResponse } from "next/server"

import { storageState } from "@/src/db/storageRepo"
import { welcomeEmailState } from "@/src/db/welcomeEmailRepo"

/**
 * IS THE DATABASE RUNNING OUT OF ROOM, OR IS A WELCOME EMAIL STUCK? 200 when
 * neither, 503 when one is or when a question failed.
 *
 * A daily job in the owner's private backup repository asks this and opens an
 * issue assigned to him on anything but 200, so the alarm reaches his phone.
 * Public on purpose, so it says one word for each and nothing else: no size, no error
 * text, no person.
 */
export const dynamic = "force-dynamic"

export async function GET() {
  const [storage, welcomeEmail] = await Promise.all([storageState(), welcomeEmailState()])
  return NextResponse.json(
    { storage, welcomeEmail },
    { status: storage === "ok" && welcomeEmail === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  )
}
