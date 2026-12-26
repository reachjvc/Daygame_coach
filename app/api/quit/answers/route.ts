import { NextResponse, type NextRequest } from "next/server"

import { checkSignIn } from "@/src/db/authResilience"
import { hasConsent } from "@/src/db/consentRepo"
import { forgetQuitAnswers, readQuitAnswers, saveQuitAnswers } from "@/src/db/quitAnswersRepo"
import { bookSentAt } from "@/src/db/quitSignupRepo"
import { createServerSupabaseClient } from "@/src/db/supabase"
import { emailIsOn } from "@/src/email/sendEmail"
import { ANSWERS_MAX_BYTES, parseSaveRequest } from "@/src/quit/answers"
import { fromThisSite, json, readJson } from "@/src/quit/requestRules"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * "TOOLS FOR QUITTING" ANSWERS ON AN ACCOUNT: READ, SAVE, ERASE.
 *
 * Saved only for an account whose "quit" yes stands (his ask, 2026-12-17: "we
 * shouldnt save it unless they want"; Plans/save-with-consent.md). Without an
 * account nothing reaches this server: the page keeps answers in its tab, or on
 * the phone when the person asks. Called only by `public/quit-save.js`.
 *
 * GET    -> { account, email, consent, answers, savedAt, canEmail, bookSent }  (signed out: account null, consent
 *        false). canEmail: this server can send email; bookSent: the account was emailed its book.
 * PUT    { answers, account, base } -> { account, savedAt }
 *        401 signed out; 403 { consent: false } without a standing yes;
 *        409 when the saved copy changed since `base`, or the page was opened
 *        for someone else (signed in or out since): it must read again.
 * DELETE -> { ok }: the saved answers are erased for real and the "quit" yes
 *        is taken back (`forget_quit_answers`).
 *
 * The rate limits live in this server's memory (src/timetrack/rateLimitService.ts
 * says why that is enough for now).
 */

/** Saves per account per minute. The page saves at most about once a second while someone types. */
const SAVES_PER_MINUTE = 120

/**
 * The cookies of the visitor saving that ended on 2026-12-18 (no row is kept
 * under them any more). A browser that still carries one is told to drop it.
 */
const OLD_VISITOR_COOKIES = ["__Host-quit_visitor", "quit_visitor"]

type Caller = { kind: "account"; userId: string; email: string | null; bookSent: boolean } | { kind: "signed-out" } | { kind: "unknown" }

async function whoIsCalling(): Promise<Caller> {
  const check = await checkSignIn(await createServerSupabaseClient())
  if (check.state === "unknown") return { kind: "unknown" }
  if (check.state === "signed-in") return { kind: "account", userId: check.user.id, email: check.user.email ?? null, bookSent: bookSentAt(check.user) !== null }
  return { kind: "signed-out" }
}

function cannotTell(): NextResponse {
  return json({ error: "Could not reach the sign-in service. Try again shortly.", retryable: true }, 503, { "retry-after": "10" })
}

function dropOldCookies(request: NextRequest, response: NextResponse): NextResponse {
  for (const name of OLD_VISITOR_COOKIES) {
    if (!request.cookies.has(name)) continue
    response.cookies.set(name, "", { httpOnly: true, sameSite: "lax", secure: name.startsWith("__Host-"), path: "/", maxAge: 0 })
  }
  return response
}

export async function GET(request: NextRequest) {
  const caller = await whoIsCalling()
  if (caller.kind === "unknown") return cannotTell()
  if (caller.kind === "signed-out") {
    return dropOldCookies(request, json({ account: null, email: null, consent: false, answers: null, savedAt: null, canEmail: emailIsOn() }))
  }
  try {
    const consent = await hasConsent(caller.userId, "quit")
    const saved = consent ? await readQuitAnswers(caller.userId) : null
    return dropOldCookies(
      request,
      json({ account: caller.userId, email: caller.email, consent, answers: saved?.answers ?? null, savedAt: saved?.savedAt ?? null, canEmail: emailIsOn(), bookSent: caller.bookSent }),
    )
  } catch (error) {
    console.error("Could not read quit answers:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not read your answers" }, 500)
  }
}

export async function PUT(request: NextRequest) {
  const refused = fromThisSite(request, ANSWERS_MAX_BYTES)
  if (refused) return refused

  const caller = await whoIsCalling()
  if (caller.kind === "unknown") return cannotTell()
  if (caller.kind === "signed-out") return json({ error: "Log in to save your answers." }, 401)
  if (!checkRateLimit(`quit-save:${caller.userId}`, SAVES_PER_MINUTE, 60_000).allowed) return json({ error: "Too many saves" }, 429)

  const read = await readJson(request, ANSWERS_MAX_BYTES)
  if ("refused" in read) return read.refused
  const save = parseSaveRequest(read.body)
  if (!save) return new NextResponse(null, { status: 400 })
  if (save.account !== caller.userId) {
    return json({ error: "This page was opened for someone else. Reload it.", accountChanged: true }, 409)
  }

  try {
    const savedAt = await saveQuitAnswers(caller.userId, save.answers, save.base)
    if (savedAt === "no-consent") return json({ error: "Saving is off for this account.", consent: false }, 403)
    if (savedAt === "conflict") {
      return json({ error: "Your answers were saved from somewhere else since. Reading them again.", conflict: true }, 409)
    }
    return json({ account: caller.userId, savedAt })
  } catch (error) {
    console.error("Could not save quit answers:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not save your answers" }, 500)
  }
}

export async function DELETE(request: NextRequest) {
  const refused = fromThisSite(request, 0)
  if (refused) return refused
  const caller = await whoIsCalling()
  if (caller.kind === "unknown") return cannotTell()
  if (caller.kind === "signed-out") return json({ error: "Log in to delete your saved answers." }, 401)
  try {
    await forgetQuitAnswers(caller.userId)
    return json({ ok: true })
  } catch (error) {
    console.error("Could not delete quit answers:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not delete your answers. Try again." }, 500)
  }
}
