import { safeNextPath } from "./safeRedirect"

/**
 * WHERE A CONFIRM-EMAIL LINK SENDS THE PERSON AFTERWARDS.
 *
 * The sign-up email's link (supabase/templates/confirm-signup.html) is
 *   /auth/confirm?token_hash=…&type=email&redirect_to=<the sign-up's emailRedirectTo>
 * and emailRedirectTo is itself `<origin>/auth/confirm?next=/quit` (or
 * `next=/redirect` from the site sign-up). So the destination is the `next`
 * inside `redirect_to`, or a plain `next` on the link. Only a same-site path
 * is used; anything else falls back to the default.
 *
 * Why the link carries a token and not the usual one-time code: that code only
 * works in the browser that signed up. People often tap the email link in
 * another browser or the mail app, and then it failed (his note, 2026-12-18:
 * "can this be changed?"). A token works in any browser.
 */
export function nextAfterConfirm(params: URLSearchParams, origin: string): string {
  const plain = params.get("next")
  if (plain) return safeNextPath(plain)
  const redirectTo = params.get("redirect_to")
  if (!redirectTo) return safeNextPath(null)
  try {
    const inner = new URL(redirectTo, origin)
    if (inner.origin !== origin) return safeNextPath(null)
    return safeNextPath(inner.searchParams.get("next"))
  } catch {
    return safeNextPath(null)
  }
}

/** The email link types /auth/confirm accepts with a token. Only the sign-up confirmation sends one today. */
export const CONFIRM_TOKEN_TYPES = ["email", "signup"] as const
export type ConfirmTokenType = (typeof CONFIRM_TOKEN_TYPES)[number]

export function confirmTokenType(value: string | null): ConfirmTokenType | null {
  return (CONFIRM_TOKEN_TYPES as readonly string[]).includes(value ?? "") ? (value as ConfirmTokenType) : null
}
