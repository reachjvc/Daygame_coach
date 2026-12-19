import { NextResponse, type NextRequest } from "next/server"

import { createCallbackSupabaseClient } from "@/src/db/supabase"
import {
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
 *                              set-a-new-password page.
 *   ?code=…                    Supabase's one-time code, from emails sent before
 *                              the templates changed. Works only in the browser
 *                              that asked for it. Kept so those emails still open.
 *
 * A link that fails sends the person back with the reason (confirmFailureOf):
 * a reset goes to the "ask again" page, a sign-up to log in.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get("code")
  const tokenHash = url.searchParams.get("token_hash")
  const tokenType = confirmTokenType(url.searchParams.get("type"))
  const resetting =
    tokenType === "recovery" ||
    (!tokenHash && nextAfterConfirm(url.searchParams, url.origin) === RESET_PASSWORD_PATH)
  const toFailure = (failure: ConfirmFailure) => NextResponse.redirect(new URL(failurePath(failure, resetting), url.origin))

  if (!code && !tokenHash) return toFailure("missing_code")
  // A token of a kind this site never sends is not one of ours: refuse it before asking the auth service.
  if (!code && !tokenType) return toFailure("link_not_supported")

  const response = NextResponse.redirect(new URL(destinationAfterConfirm(url.searchParams, url.origin, tokenType), url.origin))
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
