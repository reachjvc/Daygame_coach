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
 *
 * SIGNED, SO NOBODY CAN MAKE ONE UP (security review, 2026-12-17). The cookie
 * holds `<id>.<signature>`; a cookie whose signature the server did not make is
 * ignored. Otherwise anyone could pick ids at will (one new row per request,
 * past every limit), or plant an id of their choosing in somebody else's
 * browser and read what that person then saves under it. The signing key is
 * derived from the service-role key, which only the server holds; if that key
 * is ever replaced, visitors start over with a new id (their answers are still
 * in their browser, and the old rows go with the nightly 400-day clean-up).
 *
 * Over https the cookie is named `__Host-quit_visitor`: browsers then refuse
 * one set by another subdomain or over plain http.
 */

import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import type { NextResponse } from "next/server"
import { claimQuitAnswers } from "@/src/db/quitAnswersRepo"

/** 400 days, the longest a browser keeps a cookie. Renewed on every save. */
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** The cookie's name: with the `__Host-` guard over https (plain http, as in local tests, cannot carry it). */
export function visitorCookieName(overHttps: boolean): string {
  return overHttps ? "__Host-quit_visitor" : "quit_visitor"
}

function signingKey(): Buffer {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY")
  return createHash("sha256").update(`quit_visitor:v1:${secret}`).digest()
}

function signatureOf(id: string): string {
  return createHmac("sha256", signingKey()).update(id).digest("base64url")
}

/** The cookie value for an id the server made. */
export function visitorCookieValue(id: string): string {
  return `${id}.${signatureOf(id)}`
}

/** The visitor id in a cookie value, or null unless this server signed it. */
export function verifyVisitorCookie(value: string | undefined | null): string | null {
  if (!value) return null
  const dot = value.indexOf(".")
  if (dot < 0) return null
  const id = value.slice(0, dot)
  if (!UUID.test(id)) return null
  const given = Buffer.from(value.slice(dot + 1))
  const expected = Buffer.from(signatureOf(id))
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null
}

/** The visitor id the request carries, or null. */
export function visitorIdOf(
  request: { cookies: { get(name: string): { value: string } | undefined } },
  overHttps: boolean,
): string | null {
  try {
    return verifyVisitorCookie(request.cookies.get(visitorCookieName(overHttps))?.value)
  } catch (error) {
    // No signing key on this server: treat the request as carrying no visitor
    // rather than failing a sign-up confirmation over it.
    console.error("Could not check the quit visitor cookie:", error instanceof Error ? error.message : "unknown")
    return null
  }
}

/** Put (or renew) the visitor cookie on `response`. */
export function setVisitorCookie(response: NextResponse, visitorId: string, overHttps: boolean): void {
  response.cookies.set(visitorCookieName(overHttps), visitorCookieValue(visitorId), {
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
export function dropVisitorCookie(response: NextResponse, overHttps: boolean): void {
  response.cookies.set(visitorCookieName(overHttps), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: overHttps,
    path: "/",
    maxAge: 0,
  })
}
