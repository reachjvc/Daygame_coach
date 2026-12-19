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

/**
 * The email link types /auth/confirm accepts with a token: the sign-up
 * confirmation (`email`, or `signup` from older emails) and the password reset
 * (`recovery`). Anything else (a magic link, an invite, an address change) is
 * refused: this site sends none of them, so a link of that kind is not ours.
 */
export const CONFIRM_TOKEN_TYPES = ["email", "signup", "recovery"] as const
export type ConfirmTokenType = (typeof CONFIRM_TOKEN_TYPES)[number]

export function confirmTokenType(value: string | null): ConfirmTokenType | null {
  return (CONFIRM_TOKEN_TYPES as readonly string[]).includes(value ?? "") ? (value as ConfirmTokenType) : null
}

/**
 * THE "CONTINUE" PAGE A TOKEN LINK OPENS ON.
 *
 * A token link is used up the moment the auth service checks it. Some mail
 * programs (Outlook's safe links and the like) open every link in a mail
 * before the person does, so a link that checked itself on a page visit was
 * spent before they ever tapped it ("expired"). So a visit only shows this
 * page; the check happens when the person taps its one button (a POST to
 * /auth/confirm). The old `?code=` links are not token links and still check
 * on the visit (they only work in the browser that asked, which a scanner is not).
 */
export const CONFIRM_CONTINUE_PATH = "/auth/confirm/continue"

/** The fields a token link carries through the Continue page to the tap. */
export const CONFIRM_FORM_FIELDS = ["token_hash", "type", "redirect_to", "next"] as const

/** The set-a-new-password page. */
export const RESET_PASSWORD_PATH = "/auth/reset-password"

/**
 * Where a good link leads. A reset link always leads to the set-a-new-password
 * page, whatever address the email carries: the address comes from the link, and
 * if the project's allowed-address list ever drops ours, Supabase swaps in the
 * site's front door, which must not strand someone who asked to reset.
 */
export function destinationAfterConfirm(params: URLSearchParams, origin: string, type: ConfirmTokenType | null): string {
  if (type === "recovery") return RESET_PASSWORD_PATH
  return nextAfterConfirm(params, origin)
}

/**
 * WHY A LINK FAILED, IN WORDS THE PAGES CAN SHOW.
 *
 * Until 2026-12-19 every failure said "expired or already used". Wrong when the
 * cause was the wrong browser (the old code links), a busy service, or a link
 * that is not one of ours.
 *
 *   missing_code        the link has no code or token at all (cut off when copied)
 *   link_expired        the auth service says the link is too old or was used
 *   other_browser       an old code link, opened where it was not asked for
 *   try_again           the service is busy or unreachable: the link may still work
 *   link_not_supported  a link type this site does not send
 *   confirm_failed      anything else; the page says it does not know
 */
export const CONFIRM_FAILURES = ["missing_code", "link_expired", "other_browser", "try_again", "link_not_supported", "confirm_failed"] as const
export type ConfirmFailure = (typeof CONFIRM_FAILURES)[number]

export function isConfirmFailure(value: string | null): value is ConfirmFailure {
  return (CONFIRM_FAILURES as readonly string[]).includes(value ?? "")
}

/** The parts of the auth service's error this needs (an AuthError has all of them). */
export interface AuthFailure {
  name?: string
  code?: string
  status?: number
  message?: string
}

export function confirmFailureOf(error: AuthFailure): ConfirmFailure {
  const code = error.code ?? ""
  if (code === "otp_expired" || code === "flow_state_expired") return "link_expired"
  // The browser-bound code needs a secret saved in the browser that asked. Another browser has none.
  if (error.name === "AuthPKCECodeVerifierMissingError" || /code verifier/i.test(error.message ?? "")) return "other_browser"
  if (code === "flow_state_not_found") return "other_browser"
  if (error.status === 429 || code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return "try_again"
  // No status: the request never got an answer (offline, a dropped connection). 5xx: the service is down.
  if (error.name === "AuthRetryableFetchError" || error.status === undefined || error.status === 0 || error.status >= 500) return "try_again"
  return "confirm_failed"
}

/** The page a failed link sends the person to: a failed reset goes to ask again, a failed sign-up link to log in. */
export function failurePath(failure: ConfirmFailure, resetting: boolean): string {
  return `${resetting ? "/auth/forgot-password" : "/auth/login"}?error=${failure}`
}

/**
 * What the page says for each failure. Only `link_expired` may say "expired":
 * it is the one case where the auth service said so.
 */
export const CONFIRM_NOTICES: Record<ConfirmFailure, { signup: string; reset: string }> = {
  missing_code: {
    signup: "That confirmation link was incomplete. Try opening it again from your email, or request a new one.",
    reset: "That reset link was incomplete. Open it again from your email, or ask for a new one below.",
  },
  link_expired: {
    signup:
      "That link has expired or was already used. Confirmation links work once, within an hour. If you tapped it before, your email is confirmed: log in below.",
    reset: "That reset link has expired or was already used. Reset links work once, within an hour. Ask for a new one below.",
  },
  other_browser: {
    signup: "That link only opens in the browser you signed up in. Log in below, or request a new link.",
    reset: "That link only opens in the browser you asked for it in. Ask for a new one below and open that one.",
  },
  try_again: {
    signup: "We could not check that link just now. Wait a minute and tap it again. If it keeps failing, request a new one.",
    reset: "We could not check that link just now. Wait a minute and tap it again. If it keeps failing, ask for a new one below.",
  },
  link_not_supported: {
    signup: "That link is not one this site can open. Open it again from your email, or request a new one.",
    reset: "That link is not one this site can open. Ask for a new reset link below.",
  },
  confirm_failed: {
    signup: "Something went wrong with that link. Request a new one, or log in below if you already confirmed.",
    reset: "Something went wrong with that link. Ask for a new one below.",
  },
}
