import { isPublicPage, isUnder, ROUTES } from "@/src/shared/routes"
import { APP_UA_MARK } from "./appMode"

/**
 * IN THE PHONE APP YOU NEED AN ACCOUNT (Plans/app.md, his answer to Q5,
 * 2026-12-11: "if they install, they have to make an account").
 *
 * The website lets anyone use the front page and the quit tools signed out.
 * The app does not: proxy.ts asks this function, for every page the app
 * requests, where to send the user instead (or null: show the page).
 *
 * - The front page is never shown in the app: a signed-in user goes to Home,
 *   anyone else to sign-up (which links to log in).
 * - Signed out, the only pages that open are sign-up, log in and their
 *   steps (`/auth/*`), and the privacy page (both stores want it reachable).
 * - Private pages are left to the proxy's own rule (log in, then back).
 *
 * Done on the server, before the page is sent, so nothing flickers and a
 * signed-out user never sees a page meant for the signed-in.
 */
export const APP_SIGN_UP = "/auth/sign-up"

/** True when the request comes from the phone app (its browser name carries the mark). */
export function appGateApplies(userAgent: string | null): boolean {
  return (userAgent ?? "").includes(APP_UA_MARK)
}

/**
 * Pages the app opens signed in or not: sign-up, log in and their steps,
 * privacy, and how to delete your account (linked from privacy). The proxy skips the sign-in check for them, so they still open when
 * the sign-in service cannot be reached (else "log in again" would loop).
 */
export function appOpenToAll(pathname: string): boolean {
  return isUnder(pathname, "/auth") || isUnder(pathname, "/privacy") || isUnder(pathname, "/delete-account")
}

/** Where the app should go instead of `pathname`, or null to show it. Only for requests from the app. */
export function appGate(pathname: string, signedIn: boolean): string | null {
  if (pathname === "/") return signedIn ? ROUTES.dashboard : APP_SIGN_UP
  if (signedIn || !isPublicPage(pathname) || appOpenToAll(pathname)) return null
  return APP_SIGN_UP
}
