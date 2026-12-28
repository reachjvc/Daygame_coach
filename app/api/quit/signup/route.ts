import { randomUUID } from "node:crypto"

import type { NextRequest } from "next/server"

import { checkSignIn } from "@/src/db/authResilience"
import { saveQuitAnswers } from "@/src/db/quitAnswersRepo"
import { createServerSupabaseClient } from "@/src/db/supabase"
import { ANSWERS_MAX_BYTES, QUIT_SIGNUP_WORDING, parseSignupRequest } from "@/src/quit/answers"
import { addressOf, fromThisSite, json, readJson } from "@/src/quit/requestRules"
import { isAlreadyRegistered, mailExistingAccount } from "@/src/shared/existingAccount"
import { checkPassword, isWeakPasswordError } from "@/src/shared/passwordRules"
import { ROUTES } from "@/src/shared/routes"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * SIGN UP FROM THE QUIT PAGE'S SAVE SHEET, AND KEEP THE ANSWERS SO FAR
 * (Plans/save-with-consent.md).
 *
 * POST { email, password, answers, timezone, consent: "site-v1" }
 *   -> { pending: true, ticket }   the same answer whether the email is new or already has an
 *                          account, so nobody can test which emails are signed up here
 *                          (with the quit tool that would also say who is quitting).
 *                          An account's owner is told by email instead, with a log-in
 *                          link (src/shared/existingAccount.ts)
 *   -> 400 { error }       a password the rules refuse, or a bad body
 *
 * Why here and not on the sign-up page: the email's confirm link often opens
 * in another tab or app, where the open tab's answers are out of reach. So the
 * answers are stored at the tap, under the account this request just made
 * (the id comes from the sign-up itself, never from the browser). The ticked
 * box travels with the sign-up (`consent` in the account's metadata) and the
 * database records it (`handle_new_user`), so the save finds a standing yes.
 * A sign-up never confirmed within 7 days loses those answers nightly.
 *
 * The confirm link lands on /auth/confirm, which signs the person in and goes
 * on to the quit page.
 */

/** Sign-ups per network address per hour (people behind one router share it). */
const SIGNUPS_PER_ADDRESS_PER_HOUR = 10

/** Answers are stored only under an account this very request made (not an older unconfirmed one someone else typed in). */
const NEW_ACCOUNT_WINDOW_MS = 60_000

/**
 * The one answer. `ticket` lets the page ask /api/quit/signup/check whether the email is confirmed yet: the new
 * account's id, or an id that belongs to nobody when no account was made (so the two answers look the same).
 */
const sent = (ticket: string = randomUUID()) => ({ pending: true, ticket })

export async function POST(request: NextRequest) {
  const refused = fromThisSite(request, ANSWERS_MAX_BYTES + 4096)
  if (refused) return refused
  if (!checkRateLimit(`quit-signup:${addressOf(request)}`, SIGNUPS_PER_ADDRESS_PER_HOUR, 3_600_000).allowed) {
    return json({ error: "Too many sign-ups from here. Try again in an hour." }, 429)
  }

  const read = await readJson(request, ANSWERS_MAX_BYTES + 4096)
  if ("refused" in read) return read.refused
  const signup = parseSignupRequest(read.body)
  if (!signup) return json({ error: "Check your email address and password." }, 400)
  const weak = checkPassword(signup.password)
  if (weak) return json({ error: weak }, 400)

  const supabase = await createServerSupabaseClient()
  const already = await checkSignIn(supabase)
  if (already.state === "signed-in") return json({ error: "You are already logged in. Reload the page." }, 409)

  const confirm = new URL("/auth/confirm", request.nextUrl.origin)
  confirm.searchParams.set("next", ROUTES.quit)
  const { data, error } = await supabase.auth.signUp({
    email: signup.email,
    password: signup.password,
    options: {
      emailRedirectTo: confirm.toString(),
      data: { consent: QUIT_SIGNUP_WORDING, ...(signup.timezone ? { timezone: signup.timezone } : {}) },
    },
  })
  if (error) {
    if (isWeakPasswordError(error.message)) return json({ error: "Choose a longer password with a capital letter and a number." }, 400)
    if (isAlreadyRegistered(error.message)) {
      await mailExistingAccount(supabase, signup.email, confirm.toString())
      return json(sent())
    }
    console.error("Quit sign-up failed:", error.code ?? error.status ?? "unknown")
    return json({ error: "Could not make your account. Try again shortly." }, 502)
  }
  // An email that already has an account comes back as a stand-in with no
  // identities, or as that older unconfirmed account: nothing may be stored under either.
  const user = data.user
  if (!user) return json(sent())
  if ((user.identities ?? []).length === 0) {
    // The owner is told by email, never here (src/shared/existingAccount.ts).
    await mailExistingAccount(supabase, signup.email, confirm.toString())
    return json(sent())
  }
  if (Date.now() - Date.parse(user.created_at) > NEW_ACCOUNT_WINDOW_MS) return json(sent())

  try {
    const savedAt = await saveQuitAnswers(user.id, signup.answers, null)
    if (savedAt === "conflict" || savedAt === "no-consent") console.error("Quit sign-up: answers not kept:", savedAt)
  } catch (failure) {
    console.error("Quit sign-up: answers not kept:", failure instanceof Error ? failure.message : "unknown")
  }
  return json(sent(user.id))
}
