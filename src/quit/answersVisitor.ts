/**
 * THE VISITOR COOKIE OF "TOOLS FOR QUITTING", ON THE SERVER.
 *
 * A visitor without an account still has their answers saved (his ask,
 * 2026-12-17). The server gives their browser a random id in an http-only
 * cookie (no script on the page can read it) and keeps their answers under it
 * (`quit_answers.visitor_id`). When the same browser signs up or logs in,
 * `claimVisitorAnswers` moves those answers into the account and the cookie is
 * dropped. Called by `/api/quit/answers` and by `/auth/confirm` (the sign-up
 * email's link).
 */

import type { NextResponse } from "next/server"
import { claimQuitAnswers } from "@/src/db/quitAnswersRepo"
import { readVisitorId, VISITOR_COOKIE } from "./answers"

/** 400 days, the longest a browser keeps a cookie. Renewed on every save. */
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60

/** The visitor id the request carries, or null. */
export function visitorIdOf(request: { cookies: { get(name: string): { value: string } | undefined } }): string | null {
  return readVisitorId(request.cookies.get(VISITOR_COOKIE)?.value)
}

/** Put (or renew) the visitor cookie on `response`. */
export function setVisitorCookie(response: NextResponse, visitorId: string, overHttps: boolean): void {
  response.cookies.set(VISITOR_COOKIE, visitorId, {
    httpOnly: true,
    sameSite: "lax",
    secure: overHttps,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  })
}

/**
 * Move the visitor's answers into the account. True when done (the caller then
 * drops the cookie with `dropVisitorCookie`). Never throws: a failed move is
 * logged and answers false, so the cookie stays and the next request tries again.
 */
export async function claimVisitorAnswers(visitorId: string, userId: string): Promise<boolean> {
  try {
    await claimQuitAnswers(visitorId, userId)
    return true
  } catch (error) {
    console.error("Could not move quit answers into the account:", error instanceof Error ? error.message : "unknown")
    return false
  }
}

/** Remove the visitor cookie from the browser (its answers now belong to an account). */
export function dropVisitorCookie(response: NextResponse): void {
  response.cookies.delete(VISITOR_COOKIE)
}
