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

/**
 * THE APP SELLS NOTHING (his Q2; Apple 3.1 and Google Payments policy).
 *
 * A member who paid on the website could still open a paid page inside the app
 * by its address, and a link could lead to a page with prices. So in the app,
 * a page that sells, shows prices or needs a paid plan is not shown: the
 * signed-in user lands on a plain screen instead (`APP_WEB_ONLY`). That screen
 * must never say where or how to buy: both stores forbid steering from inside
 * the app.
 *
 * The list is written out here because proxy.ts runs on the edge and must not
 * pull in the tab bar's icons. tests/unit/native/appPaidPages.test.ts derives
 * the true list from the code (every tool that is not free, every page that
 * checks a paid plan or draws prices) and fails when this list misses one.
 */
export const APP_WEB_ONLY = "/web-only"

/** Pages that sell, show prices or need a paid plan, and everything below them. */
export const APP_PAID_PAGES: readonly string[] = [
  ROUTES.pricing,
  ROUTES.life,
  ROUTES.dating,
  // The AI chat tools: Scenarios (practice chats), Ask Coach, Inner Game.
  ROUTES.scenarios,
  ROUTES.coach,
  ROUTES.innerGame,
  // Paying for the one-to-one coaching, and its terms, which name the price.
  ROUTES.coaching,
  ROUTES.terms,
]

/** Pages below a paid page's address that sell nothing: "Your dating answers", and booking a call (no price, no way to pay). */
export const APP_FREE_UNDER_PAID: readonly string[] = [ROUTES.scenarioPreferences, ROUTES.coachingCall]

/** True when the app must not show `pathname`: it sells, shows prices, or needs a paid plan. */
export function isPaidPage(pathname: string): boolean {
  if (APP_FREE_UNDER_PAID.some((free) => isUnder(pathname, free))) return false
  return APP_PAID_PAGES.some((paid) => isUnder(pathname, paid))
}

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
  return isUnder(pathname, "/auth") || isUnder(pathname, "/privacy") || isUnder(pathname, "/delete-account") || isUnder(pathname, ROUTES.withdraw)
}

/** Where the app should go instead of `pathname`, or null to show it. Only for requests from the app. */
export function appGate(pathname: string, signedIn: boolean): string | null {
  if (pathname === "/") return signedIn ? ROUTES.dashboard : APP_SIGN_UP
  // Signed out, the rule below sends the public selling pages to sign-up; signed in, to the plain screen.
  if (signedIn && isPaidPage(pathname)) return APP_WEB_ONLY
  if (signedIn || !isPublicPage(pathname) || appOpenToAll(pathname)) return null
  return APP_SIGN_UP
}
