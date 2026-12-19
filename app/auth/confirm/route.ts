import { NextResponse, type NextRequest } from "next/server"

import { fromAnotherSite } from "@/src/audit/requestGuard"
import { createCallbackSupabaseClient } from "@/src/db/supabase"
import {
  CONFIRM_CONTINUE_PATH,
  CONFIRM_FORM_FIELDS,
  type ConfirmFailure,
  RESET_PASSWORD_PATH,
  confirmFailureOf,
  confirmTokenType,
  destinationAfterConfirm,
  failurePath,
  nextAfterConfirm,
} from "@/src/shared/confirmLink"

/** If the session cookies have not been written by now, something is wrong. */
const COOKIE_FLUSH_TIMEOUT_MS = 5_000

/** The Continue button's form is four short fields; anything near this size is not it. */
const FORM_MAX_BYTES = 8 * 1024

/**
 * Where Supabase sends the user after they click a link in an email --
 * both the signup confirmation and the password-recovery link.
 *
 * The awkward part is timing, not routing: the Supabase client writes the
 * session cookies on a later tick than exchangeCodeForSession() resolves, so
 * redirecting immediately sends the user on with no session and no error.
 * See createCallbackSupabaseClient() for the evidence. Three earlier attempts
 * at this route moved the cookie writes around; none of them could work,
 * because the problem was never where they were written.
 *
 * Two kinds of link land here:
 *   ?token_hash=…&type=email|recovery
 *                              Both emails (supabase/templates/). Work in any
 *                              browser: see src/shared/confirmLink.ts. A
 *                              `recovery` link always ends on the
 *                              set-a-new-password page. A VISIT (GET) DOES NOT
 *                              CHECK THE TOKEN: it shows the Continue page
 *                              (CONFIRM_CONTINUE_PATH), and the check is the
 *                              POST of that page's button. A mail scanner that
 *                              opens links first would otherwise use the token
 *                              up before the person taps it.
 *   ?code=…                    Supabase's one-time code, from emails sent before
 *                              the templates changed. Works only in the browser
 *                              that asked for it, so a scanner cannot spend it.
 *                              Checked on the visit, as before.
 *
 * A link that fails sends the person back with the reason (confirmFailureOf):
 * a reset goes to the "ask again" page, a sign-up to log in.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get("code")
  const tokenHash = url.searchParams.get("token_hash")
  const tokenType = confirmTokenType(url.searchParams.get("type"))

  // A token link: show the page, check nothing. Refused kinds are turned away here, without the page.
  if (!code && tokenHash && tokenType) {
    const page = new URL(CONFIRM_CONTINUE_PATH, url.origin)
    for (const field of CONFIRM_FORM_FIELDS) {
      const value = url.searchParams.get(field)
      if (value !== null) page.searchParams.set(field, value)
    }
    return NextResponse.redirect(page, 303)
  }
  return confirm(request, url.searchParams, 307)
}

/**
 * The Continue button: the one place a token is checked. Same site only (a
 * form on another site must not sign this browser in as someone else), and
 * every answer is a 303 so the browser follows it with a GET.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin")
  if (fromAnotherSite(request) || (origin !== null && origin !== request.nextUrl.origin)) {
    return new NextResponse(null, { status: 403 })
  }
  const type = (request.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase()
  if (type !== "application/x-www-form-urlencoded") return new NextResponse(null, { status: 415 })
  if (Number(request.headers.get("content-length") ?? "0") > FORM_MAX_BYTES) return new NextResponse(null, { status: 413 })

  const params = new URLSearchParams()
  const form = await request.formData()
  for (const field of CONFIRM_FORM_FIELDS) {
    const value = form.get(field)
    if (typeof value === "string") params.set(field, value)
  }
  return confirm(request, params, 303)
}

/** Checks the link in `params` and answers with a redirect of the given status. */
async function confirm(request: NextRequest, params: URLSearchParams, status: 303 | 307) {
  const origin = request.nextUrl.origin
  const code = params.get("code")
  const tokenHash = params.get("token_hash")
  const tokenType = confirmTokenType(params.get("type"))
  const resetting = tokenType === "recovery" || (!tokenHash && nextAfterConfirm(params, origin) === RESET_PASSWORD_PATH)
  const toFailure = (failure: ConfirmFailure) => NextResponse.redirect(new URL(failurePath(failure, resetting), origin), status)

  if (!code && !tokenHash) return toFailure("missing_code")
  // A token of a kind this site never sends is not one of ours: refuse it before asking the auth service.
  if (!code && !tokenType) return toFailure("link_not_supported")

  const response = NextResponse.redirect(new URL(destinationAfterConfirm(params, origin, tokenType), origin), status)
  const { supabase, cookiesWritten } = createCallbackSupabaseClient(request, response)

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: tokenType! })
  if (error) return toFailure(confirmFailureOf(error))

  // The timeout is a backstop against hanging, not an accepted outcome: if it
  // fires, the user lands logged out, which is the bug this route exists to fix.
  await Promise.race([
    cookiesWritten,
    new Promise((resolve) => setTimeout(resolve, COOKIE_FLUSH_TIMEOUT_MS)),
  ])

  return response
}
