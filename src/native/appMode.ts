/**
 * THE ONE SWITCH BETWEEN THE SITE AND THE PHONE APP (Plans/app.md, "How we make
 * sure the app never drifts from the site").
 *
 * The phone app is the live site inside a native shell, so every page is the
 * same code in both. The app adds `APP_UA_MARK` to its browser name
 * (`appendUserAgent` in capacitor.config.ts). Before the page draws, the root
 * layout runs `APP_FLAG_SCRIPT`, which marks `<html data-app>` when it sees
 * that name. Two CSS rules in app/globals.css then hide what is not for the
 * place it is in:
 *
 *   {...WEB_ONLY}  shown on the website, hidden in the app
 *   {...APP_ONLY}  shown in the app, hidden on the website
 *
 * Done in CSS, not in React, so the page is identical on the server, never
 * flickers, and stays cacheable. `isApp()` is for the rare case that needs
 * code (it runs in the browser only).
 *
 * Every use of these is listed in `APP_DIFFERENCES` (./appDifferences.ts), and
 * tests/unit/native/appDifferences.test.ts fails on an unlisted one, so the
 * app and the site cannot quietly grow apart.
 */
export const APP_UA_MARK = "10kDaysClubApp"

/** Runs in <head> before anything draws. Kept tiny and dependency-free. */
export const APP_FLAG_SCRIPT = `if(navigator.userAgent.indexOf(${JSON.stringify(APP_UA_MARK)})>-1)document.documentElement.setAttribute("data-app","")`

export const WEB_ONLY = { "data-web-only": "" } as const
export const APP_ONLY = { "data-app-only": "" } as const

/** True inside the phone app. Browser only: on the server it is always false. */
export function isApp(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent.includes(APP_UA_MARK)
}
