import type { NextRequest } from "next/server"

import { checkSignIn } from "@/src/db/authResilience"
import { confirmedEmailOf } from "@/src/db/quitSignupRepo"
import { createServerSupabaseClient } from "@/src/db/supabase"
import { addressOf, fromThisSite, json, readJson } from "@/src/quit/requestRules"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * "HAS THE LINK BEEN TAPPED YET?", asked by the page that sent the sign-up (public/quit-save.js).
 *
 * The email's link often opens in another browser (the mail app, a normal window next to a private one). That browser
 * is then logged in, and the one the person signed up in was never told: it said "Check email" for good (his note,
 * 2026-12-26). So that page asks here with the ticket its sign-up got, and once the email is confirmed it logs itself
 * in with the password the person typed on it, which it still holds in memory.
 *
 * POST { ticket }            -> { state: "waiting" | "confirmed" | "in" }
 * POST { ticket, password }  -> the same, and "in" once the password has logged this browser in
 *
 * A ticket for an email that already had an account belongs to nobody, so it says "waiting" for ever and tells a
 * stranger nothing (src/shared/existingAccount.ts).
 */
const MAX_BYTES = 1024
const ASKS_PER_MINUTE = 60
const LOGINS_PER_HOUR = 10
const TICKET_LIFE_MS = 24 * 3_600_000
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

export async function POST(request: NextRequest) {
  const refused = fromThisSite(request, MAX_BYTES)
  if (refused) return refused
  if (!checkRateLimit(`quit-signup-check:${addressOf(request)}`, ASKS_PER_MINUTE, 60_000).allowed) return json({ error: "Too many tries" }, 429)
  const read = await readJson(request, MAX_BYTES)
  if ("refused" in read) return read.refused
  const { ticket, password } = (read.body ?? {}) as { ticket?: unknown; password?: unknown }
  if (typeof ticket !== "string" || !UUID.test(ticket)) return json({ error: "Bad ticket" }, 400)
  if (password !== undefined && (typeof password !== "string" || password.length > 128)) return json({ error: "Bad password" }, 400)

  const supabase = await createServerSupabaseClient()
  if ((await checkSignIn(supabase)).state === "signed-in") return json({ state: "in" })
  try {
    const email = await confirmedEmailOf(ticket, TICKET_LIFE_MS)
    if (!email) return json({ state: "waiting" })
    if (!password) return json({ state: "confirmed" })
    if (!checkRateLimit(`quit-signup-login:${ticket}`, LOGINS_PER_HOUR, 3_600_000).allowed) return json({ state: "confirmed" })
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return json({ state: error ? "confirmed" : "in" })
  } catch (error) {
    console.error("Quit sign-up check:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not check. Try again shortly." }, 503)
  }
}
