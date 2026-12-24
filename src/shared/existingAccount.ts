import type { SupabaseClient } from "@supabase/supabase-js"

/**
 * SIGNING UP WITH AN EMAIL THAT ALREADY HAS AN ACCOUNT.
 *
 * The screen never says "this email has an account": anyone could type a
 * stranger's address and learn they use a quit and dating coach. Every sign-up
 * shows the same "check your email". The email itself tells the owner, and only
 * the owner: supabase/templates/existing-account.html, "You already have an
 * account", with a one-tap log-in link (his pick, 2026-12-24).
 *
 * How the auth service answers a known address (measured on the test backend,
 * 2026-12-24): `signUp` either fails with "User already registered" or, on some
 * versions, returns a stand-in user with no identities; it sends no email for a
 * confirmed account. `signInWithOtp` with `shouldCreateUser: false` then sends
 * the right email for each case: a confirmed account gets the sign-in link
 * (that template), an unconfirmed one gets its confirm email again, and an
 * unknown address gets nothing.
 */

/** The auth service's words for "this email has an account". */
export function isAlreadyRegistered(message: string): boolean {
  return /already\s*registered|already\s*exists/i.test(message)
}

/**
 * Mails the owner of `email` a log-in link that lands on `redirectTo` (an
 * /auth/confirm address). Never throws and never tells the caller what
 * happened, so no screen can show it.
 */
export async function mailExistingAccount(supabase: SupabaseClient, email: string, redirectTo: string): Promise<void> {
  try {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: redirectTo } })
    if (error) console.error("[existing-account] mail not sent:", error.status ?? error.code ?? "unknown")
  } catch {
    console.error("[existing-account] mail not sent: unreachable")
  }
}
