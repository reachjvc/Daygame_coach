import { NextResponse, type NextRequest } from "next/server"

import { createCallbackSupabaseClient } from "@/src/db/supabase"
import { confirmTokenType, nextAfterConfirm } from "@/src/shared/confirmLink"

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
 *   ?token_hash=…&type=email   the sign-up confirmation (supabase/templates/confirm-signup.html).
 *                              Works in any browser: see src/shared/confirmLink.ts.
 *   ?code=…                    the password-reset link. Works only in the browser
 *                              that asked for it (Supabase's one-time code).
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get("code")
  const tokenHash = url.searchParams.get("token_hash")
  const tokenType = confirmTokenType(url.searchParams.get("type"))
  const next = nextAfterConfirm(url.searchParams, url.origin)

  if (!code && !(tokenHash && tokenType)) {
    return NextResponse.redirect(new URL("/auth/login?error=missing_code", url.origin))
  }

  const response = NextResponse.redirect(new URL(next, url.origin))
  const { supabase, cookiesWritten } = createCallbackSupabaseClient(request, response)

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: tokenType! })
  if (error) {
    return NextResponse.redirect(new URL("/auth/login?error=confirm_failed", url.origin))
  }

  // The timeout is a backstop against hanging, not an accepted outcome: if it
  // fires, the user lands logged out, which is the bug this route exists to fix.
  await Promise.race([
    cookiesWritten,
    new Promise((resolve) => setTimeout(resolve, COOKIE_FLUSH_TIMEOUT_MS)),
  ])

  return response
}
