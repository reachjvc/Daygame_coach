import { isUnder, ROUTES } from "./routes"

/**
 * THE LAUNCH SITE: SMALLER THAN WHAT IS BUILT (Plans/app.md, "Launch scope").
 *
 * His ask, 2026-12-19: "I only really expect the quit tools and time feature
 * to be there, for now ... the version that should go live (of the site too)
 * should be smaller than the current version of the site." And: not by
 * throwing work away.
 *
 * So nothing is deleted. Everyone sees the launch site: the front page, the
 * quit tools, the Time Log, Home, You, sign-up and log in, privacy. Every
 * other page stays in the code, keeps its tests, and opens only for the
 * accounts listed in `FULL_SITE_ACCOUNTS` (an environment setting on the
 * server, so no account id is ever in this public repo): the owner's.
 *
 * TWO HALVES, one list:
 * - The server (proxy.ts, `scopeRedirect`) refuses a page outside
 *   `LAUNCH_PAGES` to anyone else. A list of what is IN, so a page added
 *   tomorrow is hidden until someone puts it here: the site fails small.
 * - The page hides the links to those pages (`FULL_ONLY`), by CSS before it
 *   draws, the same way the phone app's switch works (src/native/appMode.ts).
 *   The proxy writes `SCOPE_COOKIE` and the head script reads it. The cookie
 *   only shows or hides links: a forged one opens nothing, because the server
 *   half decides by the signed-in account.
 *
 * This is product scope, not a lock: the hidden pages were public until
 * 2026-12-19 and hold nothing secret. Private data is guarded as before
 * (sign-in, and row-level security in the database).
 *
 * The phone app is always the launch site, for every account (it also never
 * sells: src/native/appGate.ts).
 */

/** Tools on Home for everyone, in the site and the app (ids from `TOOLS` in components/navTabs.ts). */
export const LAUNCH_TOOLS: readonly string[] = ["quit-nicotine", "time"]

/**
 * Every page in the launch site, and everything below it. "/" means the front
 * page only. Not here, so refused to all but the listed accounts: Plan,
 * Training, The Field, the audit, Procrastination, Black Box, All tools,
 * Dating and its tools, Life, Prices, Articles, Backstage, the lab (`/test`)
 * and the admin pages.
 */
export const LAUNCH_PAGES: readonly string[] = [
  "/",
  // The link-preview picture: crawlers fetch it for the front page.
  "/opengraph-image",
  "/auth",
  // Where sign-in and the email link hand over (app/redirect/page.tsx).
  "/redirect",
  ROUTES.quit,
  ROUTES.dashboard,
  ROUTES.time,
  ROUTES.settings,
  "/privacy",
  "/delete-account",
  ROUTES.withdraw,
  // Paying for coaching and its terms (both 404 until payments are set up).
  ROUTES.coaching,
  ROUTES.terms,
  // The phone app's "Not available in the app" screen (src/native/appGate.ts).
  "/web-only",
]

/** True when `pathname` is part of the launch site. */
export function inLaunchScope(pathname: string): boolean {
  return LAUNCH_PAGES.some((page) => (page === "/" ? pathname === "/" : isUnder(pathname, page)))
}

/**
 * Is this account one that sees the whole site? `list` is the comma-separated
 * `FULL_SITE_ACCOUNTS` setting: account ids, spaces allowed. Unset or empty:
 * nobody.
 */
export function isFullAccount(userId: string | null | undefined, list: string | undefined): boolean {
  if (!userId || !list) return false
  return list
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .includes(userId)
}

/**
 * TESTS AND DEVELOPMENT SEE THE WHOLE SITE: `SITE_SCOPE=full`.
 *
 * Every end-to-end test of Plan, Training, Dating and the rest still runs,
 * against the hidden pages the owner keeps using. A test of the launch site
 * sets the cookie to "launch" in its own browser and gets the launch site from
 * the same server. Production never sets `SITE_SCOPE`, so there the cookie
 * decides nothing.
 */
export function everyoneSeesFull(siteScope: string | undefined, cookie: string | undefined): boolean {
  return siteScope === "full" && cookie !== "launch"
}

/**
 * Where to send a request for `pathname` that the launch site does not hold,
 * or null to let it through. Signed in: Home. Signed out, a public page (Life,
 * Dating, Prices): the front page. Signed out, a private page: null, so the
 * proxy's own rule sends them to log in first, and a listed account that
 * signs in still lands where it was going.
 */
export function scopeRedirect(pathname: string, opts: { signedIn: boolean; isPublic: boolean; full: boolean }): string | null {
  if (opts.full || inLaunchScope(pathname)) return null
  if (opts.signedIn) return ROUTES.dashboard
  return opts.isPublic ? "/" : null
}

/** The cookie the proxy writes and the head script reads: "full" shows the links to the whole site. */
export const SCOPE_COOKIE = "site_scope"

/**
 * THE OWNER'S SWITCH (his ask, 2026-12-25: "make it a toggle, so that i can
 * easily switch between what the normal user sees, and what i see").
 *
 * A listed account may set `SCOPE_COOKIE` to "launch" and gets the launch site
 * from both halves, server and page, until it switches back. The proxy marks a
 * listed account's browser with `SWITCH_COOKIE`, and only that draws the
 * switch (`ViewSwitch`). A forged mark draws a switch that opens nothing.
 */
export const SWITCH_COOKIE = "site_switch"

/** Does this listed account see the whole site now, or has it switched to the visitor's view? */
export function listedSeesFull(listed: boolean, cookie: string | undefined): boolean {
  return listed && cookie !== "launch"
}

/** True when a `document.cookie` string belongs to a browser that gets the switch. */
export function hasSwitchCookie(cookies: string): boolean {
  return `; ${cookies};`.includes(`; ${SWITCH_COOKIE}=1;`)
}

export type SiteView = "full" | "launch"

/** The view a browser with the switch is on, or null for everyone who gets no switch. */
export function switchView(cookies: string): SiteView | null {
  if (!hasSwitchCookie(cookies)) return null
  return hasFullCookie(cookies) ? "full" : "launch"
}

/** Remember which view this browser asked for. The caller reloads: the server decides on the next page. */
export function chooseScope(view: SiteView): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : ""
  document.cookie = `${SCOPE_COOKIE}=${view}; Max-Age=${60 * 60 * 24 * 365}; path=/; SameSite=Lax${secure}`
}

/**
 * Runs in <head> before anything draws: marks `<html data-full>` when the
 * cookie says so. Kept tiny and dependency-free, like the app's flag script.
 */
export const FULL_FLAG_SCRIPT = `if(("; "+document.cookie).indexOf(${JSON.stringify(`; ${SCOPE_COOKIE}=full`)})>-1)document.documentElement.setAttribute("data-full","")`

/** True when a `document.cookie` string carries the whole-site mark. The same test as `FULL_FLAG_SCRIPT`. */
export function hasFullCookie(cookies: string): boolean {
  return `; ${cookies}`.includes(`; ${SCOPE_COOKIE}=full`)
}

/**
 * AFTER A MOVE INSIDE THE SITE, ASK AGAIN. The head script runs once per full
 * page load, but signing in ends with a move inside the site, whose answer is
 * the first to carry the cookie. `ScopeFlagSync` calls this on every move.
 */
export function syncFullFlag(): void {
  if (typeof document === "undefined") return
  document.documentElement.toggleAttribute("data-full", hasFullCookie(document.cookie))
}

/** Shown only to accounts that see the whole site, never in the app (app/globals.css). */
export const FULL_ONLY = { "data-full-only": "" } as const
/** Shown only in the launch site (everyone else, and always in the app). */
export const LAUNCH_ONLY = { "data-launch-only": "" } as const

/** Attributes for a Home tile: nothing for a launch tool, `FULL_ONLY` for the rest. */
export function launchAttrs(toolId: string): Record<string, string> {
  return LAUNCH_TOOLS.includes(toolId) ? {} : FULL_ONLY
}
