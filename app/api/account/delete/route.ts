import { NextResponse } from "next/server"
import { requireAuth } from "@/src/db/auth"
import { DELETE_CONFIRM_WORD, deleteAccount } from "@/src/account/deleteAccount"
import { isSettingsError } from "@/src/settings/settingsService"

/**
 * POST: delete the signed-in account and all its data (src/account/deleteAccount.ts).
 *
 * Asks for `{ "confirm": "DELETE" }` as JSON. JSON only: a form on another site
 * cannot send that content type without the browser asking this site first,
 * so no other page can press this button for someone.
 */
export async function POST(request: Request) {
  const auth = await requireAuth(request)
  if (!auth.success) return auth.response

  if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) {
    return NextResponse.json({ error: "Send JSON." }, { status: 415 })
  }
  const body = (await request.json().catch(() => null)) as { confirm?: unknown } | null
  if (body?.confirm !== DELETE_CONFIRM_WORD) {
    return NextResponse.json({ error: `Type ${DELETE_CONFIRM_WORD} to confirm.` }, { status: 400 })
  }

  try {
    await deleteAccount(auth.userId)
  } catch (error) {
    console.error("Account deletion failed:", error)
    const billing = isSettingsError(error)
    return NextResponse.json(
      {
        error: billing
          ? "Your subscription could not be ended, so nothing was deleted. Try again, or write to support."
          : "Your account could not be deleted. Try again.",
      },
      { status: billing ? 502 : 500 },
    )
  }

  // The login is gone; drop this browser's copy of the session too.
  await auth.supabase.auth.signOut({ scope: "local" }).catch(() => undefined)
  return NextResponse.json({ deleted: true })
}
