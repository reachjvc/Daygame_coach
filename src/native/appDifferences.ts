/**
 * EVERY PLACE THE PHONE APP DIFFERS FROM THE WEBSITE (Plans/app.md, "How we
 * make sure the app never drifts from the site").
 *
 * The app shows the live site, so by default the two are the same page. The
 * only exceptions are the uses of `WEB_ONLY`, `APP_ONLY`, `coreAttrs` and
 * `isApp` (./appMode.ts, ./appCore.ts), and each one is listed here with how
 * many times the file uses them. tests/unit/native/appDifferences.test.ts
 * counts them in the code and fails when a file differs from this list. So a
 * new difference is a choice written down, never an accident.
 *
 * The app's own native parts (the screen edges, the no-internet page) live in
 * `mobile/` and are listed in Plans/app.md.
 */
export const APP_DIFFERENCES: readonly { file: string; uses: number; what: string }[] = [
  { file: "src/hometab/components/HomePage.tsx", uses: 7, what: "Home in the app: tiles for the quit tools, Black Box and Time Log only (an app-only Quit tile); no Dating or All tools tile; no Plan, Training or Field card" },
  { file: "components/MobileTabBar.tsx", uses: 1, what: "No Plan tab in the app" },
  { file: "components/AppFrame.tsx", uses: 1, what: "No Plan link in the app's wide-screen header (tablets)" },
  { file: "src/home/components/HomePage.tsx", uses: 2, what: "Front page in the app: only the Quit door; a signed-in user goes straight to Home" },
  { file: "src/home/components/PublicShell.tsx", uses: 1, what: "No Prices link in the app's footer" },
  { file: "src/home/components/CheckoutButton.tsx", uses: 1, what: "No buy button anywhere in the app (store rules)" },
  { file: "src/settings/components/SettingsPage.tsx", uses: 1, what: "You in the app: Profile only; no Scenarios, Dating or Billing tabs" },
]
