# The app: plan

**Status (2026-12-11):** step 1 started. The Android app builds and opens the live site on the test phone (emulator),
with our icon and a dark start screen. Next: step 1b (room for the phone's top bar). Q1-Q4 still open; nothing bought.

## What we build (plain words)

A real app for Android and iPhone, installed from the Play Store and the App Store. Inside, it shows the live site,
so it looks and works exactly like the site, and every site update reaches the app at once without store review.
On top, the app adds what a website cannot do: notifications that arrive when the app is closed, a timer that shows
on the lock screen and keeps counting with the phone in a pocket, and a proper screen when there is no internet.

His asks this covers (docs/tech/app.md): "a real installed app", notifications when closed, a timer that keeps
counting "with the screen dark or the phone in a pocket", "app must work for both" (Android and iPhone), login built once.

## Why this way (Claude's pick)

- Tool: Capacitor 9 (checked on npm 2026-12-11: `@capacitor/core` 9.1.1). It wraps the site in a native app shell.
- Rejected: a full rebuild in Expo / React Native. Every screen redrawn in another technology, two products to keep
  in step forever, the look drifts. Worth it only if many users later say the app feels slow.
- Login works as-is: the site uses email + password (`signInWithPassword`), which works inside an app.
  (Google login would have needed extra work; the site has none.)
- Cost of this pick: scrolling feels a little less smooth than a fully native app, and Apple may call the app "just
  a website" (risk R1 below).

## Steps

Android first: his phone is Android, and the Android build tools (SDK, emulator) are already on his PC.

1. **App shell, Android** (Claude, no money). New folder `mobile/` with the Capacitor project. Opens
   10kdaysclub.com; own icon and start screen from `public/icon-*`; Android back button goes back a page; links
   to other sites open in the phone's browser; the top bar matches the site's dark colour. Needs a newer Java
   (free download, no account). Tested in the headless Pixel 7 emulator (`phone.sh`, private tech notes).
   Done when: the app opens, logs in, and the quit tools, timer and dashboard work as on the site.
   Done 2026-12-11: `capacitor.config.ts`, `mobile/android/`, icons from `mobile/make-icons.mjs`, test
   `tests/unit/mobile/capacitorConfig.test.ts`. Build: `cd mobile/android && JAVA_HOME=~/.local/jdk-21 ./gradlew assembleDebug`.
1b. **Room for the phone's top bar** (Claude). In the app the page draws under the clock and battery (the site
   asks for full-screen, `viewportFit: "cover"` in `app/layout.tsx`). Fix in the site, not the app: every page top
   and sticky bar keeps `env(safe-area-inset-top)` free, as `app/quit/layout.tsx` already does. Browsers show no
   change; iPhones that saved the site to the home screen get the same fix. Each everyday page checked on the emulator.
2. **No-internet screen** (Claude). First version done: `mobile/www/offline.html` shows "No connection" instead of
   a blank error and retries by itself when back online. Still to do: the timer page stored too, so it opens offline
   (today `public/sw.js` stores only that page, for the site).
3. **Notifications when closed** (Claude, after his Firebase step H3). Phones' own notification service (Firebase,
   free) next to today's browser notifications. Server: `src/notifications/pushService.ts` sends to both; the
   `push_devices` table learns which kind each device is (database change tested on the test database first).
4. **Timer on the lock screen, Android** (Claude). While a timer runs, a fixed notification shows a live clock and a
   Stop button, so it keeps counting in a pocket.
5. **Play Store** (Claude prepares, he does H2, H5, H6). Store page text and screenshots, privacy page (exists at
   /privacy), the data-safety form (the app holds health, addiction and sex-life data: answered carefully), content
   rating. The app's signing key is backed up in two places: losing it means the app can never be updated.
6. **iPhone** (after Android is live and Q2 is answered). Same shell. Built on GitHub's Mac machines: free for public
   repos (GitHub docs, checked 2026-12-11), so no Mac to buy. Adds the iPhone lock-screen timer (a small part in
   Apple's own language, Swift). Test via Apple's TestFlight on a borrowed iPhone (Q3).
7. **Native extras that make it a real app, not a website in a frame** (Claude; also Apple's rule 4.2):
   - App lock: fingerprint / face to open, off by default. The app holds addiction and sex-life data.
   - Home-screen widget: days since quitting, one glance, no app open.
   - Links to 10kdaysclub.com from email or chat open in the app, not the browser.
   - Small phone buzz on key taps (a quit-tool tap, timer start and stop).
8. **Guards** (Claude). A CI check that the app still builds on every ship; a test that the app opens the site, logs
   in and receives a test notification on the emulator.

Rough effort (Claude's guess): steps 1-4 a few sessions; Play Store about 3 weeks of mostly waiting (H5);
iPhone a few more sessions plus Apple's review rounds.

## What he does (hand-holding), in order

- H1. Answer Q1-Q4 below (10 min).
- H2. **Costs money: Google Play account, $25 once.** Sign up and verify ID; only he can (30 min, then Google's wait).
- H3. Make a free Firebase project with his Google login; Claude gives click-by-click steps (10 min).
- H4. Install the test app on his Android from a file Claude sends (5 min, once).
- H5. Only if Q1 = personal account: find 12 testers who keep the test app for 14 days in a row (Google's rule for
  personal accounts made after Nov 2023; checked on Google's help page 2026-12-11). Biggest time cost on his side.
- H6. Approve the store page text and screenshots (20 min, on a review page).
- H7. **Costs money: Apple developer account, $99 a year.** Sign up and verify ID (30 min, then Apple's wait).
- Everything else Claude does: building, testing, store forms, uploads, fixing review rejections.

## Questions for him

1. **Q1. Store accounts as a company or as yourself?** Recommend: company, if 10K Days Club is registered (CVR).
   Then the stores show "10K Days Club", not your own name, next to an app about porn and addiction, and Google's
   12-testers rule (H5) does not apply. Needs a free D-U-N-S number (applied for online, can take weeks).
   Cost if wrong: your full name on the store page, and changing later is a hassle.
2. **Q2. Sell inside the app?** Recommend: the first app version sells nothing; payments stay on the website.
   Apple and Google demand their own payment system (and a cut) for paid app features. Cost if wrong: rejection.
3. **Q3. Who tests on an iPhone?** You carry Android. Recommend: one friend with an iPhone, for step 6 only.
4. **Q4. B1 in Plans/quit-finish.md: save quit answers to the account.** The app keeps its own storage, apart from
   the phone's browser. Today a user who moves from the site to the app loses his quit date and answers.
   Recommend: yes, before the app goes to testers. Cost if wrong: every early user starts over in the app.

## Risks

- R1. **Apple says "just a website" (rule 4.2).** Forum reports (2026) show such rejections even with native extras.
  Our answer: real notifications, the lock-screen timer and the offline screen. Fallback if still rejected: store
  the app's screens inside the app instead of loading the site (a bigger job, done only if needed).
- R2. **Google's 14-day test** sets the earliest Play Store date about 3 weeks after the first test build (H5).
- R3. Each site ship also changes the app. A broken ship breaks both; the CI gates already stop most of that.
