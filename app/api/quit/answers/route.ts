import { NextResponse, type NextRequest } from "next/server"
import { randomUUID } from "node:crypto"

import { checkSignIn } from "@/src/db/authResilience"
import { requestIsHttps } from "@/src/db/authCookies"
import { readQuitAnswers, saveQuitAnswers, type QuitOwner } from "@/src/db/quitAnswersRepo"
import { createServerSupabaseClient } from "@/src/db/supabase"
import { ANSWERS_MAX_BYTES, parseSaveRequest } from "@/src/quit/answers"
import { claimVisitorAnswers, dropVisitorCookie, setVisitorCookie, visitorIdOf } from "@/src/quit/answersVisitor"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * "TOOLS FOR QUITTING" ANSWERS: READ AND SAVE (his ask, 2026-12-17: "save
 * immediately for the user, and on signup save for the account").
 *
 * Called only by `public/quit-save.js` on the quit page. Open to visitors
 * without an account: they are known by the http-only visitor cookie the first
 * save sets (`src/quit/answersVisitor.ts`). A signed-in caller's request first
 * moves any visitor answers of this browser into the account.
 *
 * A visitor's cookie is signed by the server, so ids cannot be made up
 * (src/quit/answersVisitor.ts).
 *
 * GET  -> { account, answers, savedAt }  (account: the account id, or null for a visitor)
 * PUT  { answers, account, base } -> { account, savedAt }, or 409 when the
 *      saved copy changed since `base` (another device saved first)
 *
 * A PUT whose `account` is not who the server sees is refused (409): the page
 * was loaded for someone else (signed in or out since), so it must read again
 * instead of saving one person's answers for another.
 *
 * The rate limits live in this server's memory (src/timetrack/rateLimitService.ts
 * says why that is enough for now).
 */

const NO_STORE = { "cache-control": "no-store" }

/** Saves per owner per minute. The page saves at most about once a second while someone types. */
const SAVES_PER_MINUTE = 120
/** New visitor ids per network address per hour. */
const NEW_VISITORS_PER_HOUR = 30
/** Saves per network address per minute, whoever sends them (people behind one router share it). */
const SAVES_PER_ADDRESS_PER_MINUTE = 600

type Caller = { kind: "account"; userId: string } | { kind: "visitor"; visitorId: string | null } | { kind: "unknown" }

async function whoIsCalling(request: NextRequest, overHttps: boolean): Promise<Caller> {
  const check = await checkSignIn(await createServerSupabaseClient())
  if (check.state === "unknown") return { kind: "unknown" }
  if (check.state === "signed-in") return { kind: "account", userId: check.user.id }
  return { kind: "visitor", visitorId: visitorIdOf(request, overHttps) }
}

/** The caller's network address as the host in front of us reports it. */
function addressOf(request: NextRequest): string {
  return (request.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "unknown"
}

/** The body as text, or null once it passes `max` bytes (read in pieces, so a body without a length is capped too). */
async function readCapped(request: NextRequest, max: number): Promise<string | null> {
  if (!request.body) return ""
  const reader = request.body.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return null
    }
    parts.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(parts))
}

function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE })
}

function cannotTell(): NextResponse {
  return NextResponse.json(
    { error: "Could not reach the sign-in service. Try again shortly.", retryable: true },
    { status: 503, headers: { ...NO_STORE, "retry-after": "10" } },
  )
}

export async function GET(request: NextRequest) {
  const overHttps = requestIsHttps(request.headers)
  const caller = await whoIsCalling(request, overHttps)
  if (caller.kind === "unknown") return cannotTell()

  try {
    if (caller.kind === "visitor") {
      const saved = caller.visitorId ? await readQuitAnswers({ visitorId: caller.visitorId }) : null
      return json({ account: null, answers: saved?.answers ?? null, savedAt: saved?.savedAt ?? null })
    }
    const visitorId = visitorIdOf(request, overHttps)
    const claimed = visitorId ? await claimVisitorAnswers(visitorId, caller.userId) : false
    const saved = await readQuitAnswers({ userId: caller.userId })
    const answer = json({ account: caller.userId, answers: saved?.answers ?? null, savedAt: saved?.savedAt ?? null })
    if (claimed) dropVisitorCookie(answer, overHttps)
    return answer
  } catch (error) {
    console.error("Could not read quit answers:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not read your answers" }, 500)
  }
}

export async function PUT(request: NextRequest) {
  // Only a JSON body, and only from this site.
  const type = (request.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase()
  if (type !== "application/json") return new NextResponse(null, { status: 415 })
  const origin = request.headers.get("origin")
  if (origin !== null && origin !== request.nextUrl.origin) return new NextResponse(null, { status: 403 })
  if (Number(request.headers.get("content-length") ?? "0") > ANSWERS_MAX_BYTES) return new NextResponse(null, { status: 413 })
  const address = addressOf(request)
  if (!checkRateLimit(`quit-save-address:${address}`, SAVES_PER_ADDRESS_PER_MINUTE, 60_000).allowed) {
    return json({ error: "Too many saves" }, 429)
  }

  const text = await readCapped(request, ANSWERS_MAX_BYTES)
  if (text === null) return new NextResponse(null, { status: 413 })
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return new NextResponse(null, { status: 400 })
  }
  const save = parseSaveRequest(body)
  if (!save) return new NextResponse(null, { status: 400 })

  const overHttps = requestIsHttps(request.headers)
  const caller = await whoIsCalling(request, overHttps)
  if (caller.kind === "unknown") return cannotTell()
  const account = caller.kind === "account" ? caller.userId : null
  if (save.account !== account) return json({ error: "This page was opened for someone else. Reload it.", accountChanged: true }, 409)

  let owner: QuitOwner
  let newVisitor: string | null = null
  if (caller.kind === "account") {
    owner = { userId: caller.userId }
  } else if (caller.visitorId) {
    owner = { visitorId: caller.visitorId }
  } else {
    if (!checkRateLimit(`quit-new-visitor:${address}`, NEW_VISITORS_PER_HOUR, 3_600_000).allowed) {
      return json({ error: "Too many new visitors from this address" }, 429)
    }
    newVisitor = randomUUID()
    owner = { visitorId: newVisitor }
  }
  const key = "userId" in owner ? owner.userId : owner.visitorId
  if (!checkRateLimit(`quit-save:${key}`, SAVES_PER_MINUTE, 60_000).allowed) return json({ error: "Too many saves" }, 429)

  try {
    const visitorId = visitorIdOf(request, overHttps)
    const claimed = caller.kind === "account" && visitorId ? await claimVisitorAnswers(visitorId, caller.userId) : false
    const savedAt = await saveQuitAnswers(owner, save.answers, save.base)
    if (savedAt === "conflict") {
      const answer = json({ error: "Your answers were saved from somewhere else since. Reading them again.", conflict: true }, 409)
      if (claimed) dropVisitorCookie(answer, overHttps)
      return answer
    }
    const answer = json({ account, savedAt })
    if (claimed) dropVisitorCookie(answer, overHttps)
    if (caller.kind === "visitor") setVisitorCookie(answer, newVisitor ?? caller.visitorId!, overHttps)
    return answer
  } catch (error) {
    console.error("Could not save quit answers:", error instanceof Error ? error.message : "unknown")
    return json({ error: "Could not save your answers" }, 500)
  }
}
