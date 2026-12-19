/**
 * EVERY PLACE THE PHONE APP DIFFERS FROM THE WEBSITE (Plans/app.md, "How we
 * make sure the app never drifts from the site").
 *
 * The app shows the live site, so by default the two are the same page. The
 * only exceptions are the uses of `WEB_ONLY`, `APP_ONLY`, `coreAttrs`, `isApp`,
 * `APP_CORE_TOOLS` and `appGate` (./appMode.ts, ./appCore.ts, ./appGate.ts),
 * and each one is listed here with how
 * many times the file uses them. tests/unit/native/appDifferences.test.ts
 * counts them in the code and fails when a file differs from this list. So a
 * new difference is a choice written down, never an accident.
 *
 * The app's own native parts (the screen edges, the no-internet page) live in
 * `mobile/` and are listed in Plans/app.md.
 */
export const APP_DIFFERENCES: readonly { file: string; uses: number; what: string }[] = [
  { file: "proxy.ts", uses: 1, what: "An account is needed in the app: signed out, every page but sign-up, log in and privacy goes to sign-up; the front page goes to Home or sign-up (his Q5). Pages that sell, show prices or need a paid plan (prices, Life, Dating, Scenarios, Ask Coach, Inner Game) show a plain \"Not available in the app\" screen with a way back Home, no buy wording (his Q2; store rules)" },
  { file: "src/hometab/components/HomePage.tsx", uses: 8, what: "Home in the app: tiles for the quit tools, the 12 lies test and Time Log only (app-only Quit and Beliefs tiles; his Q4); no Black Box, Dating or All tools tile; no Plan, Training or Field card" },
  { file: "components/MobileTabBar.tsx", uses: 1, what: "No Plan tab in the app" },
  { file: "components/AppFrame.tsx", uses: 1, what: "No Plan link in the app's wide-screen header (tablets)" },
  { file: "src/home/components/PublicShell.tsx", uses: 1, what: "No Prices link in the app's footer" },
  { file: "src/home/components/CheckoutButton.tsx", uses: 1, what: "No buy button anywhere in the app (store rules)" },
  { file: "src/notifications/pushClient.ts", uses: 1, what: "Browser notifications are never offered inside the app (the iPhone app would else say \"add to Home Screen\"); the app's own way comes with its Firebase part" },
  { file: "src/settings/components/SettingsPage.tsx", uses: 3, what: "You in the app: Profile only, without its Dating section; no Scenarios, Dating or Billing tabs; no Training (weights and plates) card" },
  { file: "src/settings/components/AppLockRow.tsx", uses: 1, what: "App lock switch in You > Profile, app only, and only when the app says it can do it (the phone's fingerprint, face or PIN; step 8)" },
]
