/**
 * EVERY PLACE THE PHONE APP DIFFERS FROM THE WEBSITE (Plans/app.md, "How we
 * make sure the app never drifts from the site").
 *
 * The app shows the live site, so by default the two are the same page. The
 * only exceptions are the uses of `WEB_ONLY`, `APP_ONLY`, `isApp` and `appGate`
 * (./appMode.ts, ./appGate.ts), and each one is listed here with how
 * many times the file uses them. tests/unit/native/appDifferences.test.ts
 * counts them in the code and fails when a file differs from this list. So a
 * new difference is a choice written down, never an accident.
 *
 * The app's own native parts (the screen edges, the no-internet page) live in
 * `mobile/` and are listed in Plans/app.md.
 *
 * What the app holds (the quit tools and the Time Log) is not here: it is the
 * launch site's list, the same for the website's visitors
 * (src/shared/siteScope.ts). The app is the launch site for every account.
 */
export const APP_DIFFERENCES: readonly { file: string; uses: number; what: string }[] = [
  { file: "proxy.ts", uses: 1, what: "An account is needed in the app: signed out, every page but sign-up, log in and privacy goes to sign-up; the front page goes to Home or sign-up (his Q5). Pages that sell, show prices or need a paid plan (prices, Life, Dating, Scenarios, Ask Coach, Inner Game) show a plain \"Not available in the app\" screen with a way back Home, no buy wording (his Q2; store rules)" },
  { file: "src/home/components/CheckoutButton.tsx", uses: 1, what: "No buy button anywhere in the app (store rules)" },
  { file: "src/notifications/pushClient.ts", uses: 1, what: "Browser notifications are never offered inside the app (the iPhone app would else say \"add to Home Screen\"); the app's own way comes with its Firebase part" },
  { file: "src/shared/components/VisitCounter.tsx", uses: 1, what: "The visitor count marks a visit's first page as made in the app, so the dashboard can tell app visits from website visits; nothing else differs" },
  { file: "src/settings/components/AppLockRow.tsx", uses: 1, what: "App lock switch in You > Profile, app only, and only when the app says it can do it (the phone's fingerprint, face or PIN; step 8)" },
]
