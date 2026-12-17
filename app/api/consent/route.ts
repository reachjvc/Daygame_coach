import type { NextRequest } from "next/server"

import { checkSignIn } from "@/src/db/authResilience"
import { giveConsent } from "@/src/db/consentRepo"
import { createServerSupabaseClient } from "@/src/db/supabase"
import { fromThisSite, json, readJson } from "@/src/quit/requestRules"
import { CONSENT_WORDINGS } from "@/src/shared/consentWordings"

/**
 * A SIGNED-IN PERSON SAYS YES (Plans/save-with-consent.md).
 *
 * POST { wording: "quit-v1" | "site-v1" } -> { ok }
 *
 * Called when the person ticks a box and taps its button: the quit page's
 * save sheet for an account without a "quit" yes, and the one-time ask for
 * accounts made before the sign-up box existed. The yes is recorded with the
 * exact words (`consent_wordings`) and the time.
 */
export async function POST(request: NextRequest) {
  const refused = fromThisSite(request, 1024)
  if (refused) return refused
  const check = await checkSignIn(await createServerSupabaseClient())
  if (check.state === "unknown") return json({ error: "Could not reach the sign-in service. Try again shortly.", retryable: true }, 503)
  if (check.state !== "signed-in") return json({ error: "Log in first." }, 401)

  const read = await readJson(request, 1024)
  if ("refused" in read) return read.refused
  const wording = (read.body as { wording?: unknown } | null)?.wording
  if (typeof wording !== "string" || !CONSENT_WORDINGS[wording]) return json({ error: "Unknown wording" }, 400)

  try {
    await giveConsent(check.user.id, wording)
    return json({ ok: true })
  } catch (error) {
    console.error("Could not record a yes:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not save your choice. Try again." }, 500)
  }
}
