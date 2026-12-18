import type { CapacitorConfig } from "@capacitor/cli"
import { BRAND } from "./src/shared/brand"
import { APP_UA_MARK } from "./src/native/appMode"

/**
 * The phone app (Plans/app.md). A native shell around the live site: the app
 * opens 10kdaysclub.com, so it looks and works exactly like the site, and each
 * ship reaches the app at once. Native parts (notifications, lock-screen
 * timer, offline screen) are added on top.
 *
 * WHY THE LIVE SITE AND NOT SCREENS PACKED INTO THE APP. About 30 pages are
 * built on the server and login lives in the site's cookies. Packing the
 * screens into the app would mean a second login system and a second version
 * of those pages, kept in step forever (Plans/app.md, "Why this way").
 *
 * CAP_SERVER_URL points a test build at a local dev server. A store build must
 * never carry it: Apple rejects an app that loads a dev address, and
 * tests/unit/mobile/capacitorConfig.test.ts checks the default.
 */
export const LIVE_APP_URL = "https://10kdaysclub.com"

const config: CapacitorConfig = {
  // Permanent once the app is in a store: the stores know the app by this id.
  appId: "com.tenkdaysclub.app",
  appName: BRAND.name,
  // Only the offline page lives here; every other screen comes from the site.
  webDir: "mobile/www",
  // Lets the site tell it runs inside the app (src/native/appMode.ts).
  appendUserAgent: APP_UA_MARK,
  backgroundColor: "#121212",
  server: {
    url: process.env.CAP_SERVER_URL || LIVE_APP_URL,
    // Shown instead of a blank error when the site cannot load (no internet).
    errorPath: "offline.html",
    cleartext: Boolean(process.env.CAP_SERVER_URL?.startsWith("http://")),
  },
  android: { path: "mobile/android" },
  ios: {
    path: "mobile/ios",
    // "never": the page runs under the notch and the home bar, and the site keeps
    // those strips free itself with env(safe-area-inset-*). Any other value makes
    // iOS add its own padding on top, so the edges would be padded twice.
    contentInset: "never",
  },
  plugins: {
    SplashScreen: { launchShowDuration: 0, backgroundColor: "#121212" },
    // The screen edges are handled in MainActivity.java (the WebView sits
    // between the clock and the gesture bar), so Capacitor must not also do it.
    // style "DARK": light icons, for the site's dark background.
    SystemBars: { insetsHandling: "disable", style: "DARK" },
  },
}

export default config
