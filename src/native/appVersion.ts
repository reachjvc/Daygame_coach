/**
 * THE ONE PLACE THAT SAYS HOW OLD A PHONE APP MAY BE (Plans/app.md, drift rule 5).
 *
 * The site changes every day; an installed app changes only when the user
 * updates it from the store. The site never asks "which version are you?" to
 * decide what to show (it asks "can you do X?" before using a phone part). This
 * number is only the last resort: an app with a build number below it shows a
 * full-screen "Please update" (src/native/AppUpdateGate.tsx) instead of a page
 * that might break.
 *
 * The build number is the app's `versionCode` (mobile/android/app/build.gradle).
 * Raise MIN_APP_BUILD ONLY when the site truly stops working for older apps, and
 * only after the newer app is live in the store. It may never be above the
 * newest build in build.gradle, and the iPhone's CURRENT_PROJECT_VERSION (mobile/ios,
 * project.pbxproj) must be at least it too (tests/unit/native/appUpdateGate.test.tsx).
 */
export const MIN_APP_BUILD = 2

/** Where "Update" goes: the app's Play Store page, found by its permanent app id (capacitor.config.ts). */
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.tenkdaysclub.app"

/**
 * True when the app is known to be older than the minimum. A build number that
 * is missing or unreadable (an app too old to tell, a plugin that failed) is
 * never "too old": the person sees the page, not a wall.
 */
export function isBelowMinimum(build: unknown, minimum: number = MIN_APP_BUILD): boolean {
  const n = typeof build === "number" ? build : typeof build === "string" && /^\d+$/.test(build.trim()) ? Number(build) : NaN
  return Number.isFinite(n) && n < minimum
}
