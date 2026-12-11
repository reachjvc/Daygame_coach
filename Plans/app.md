# The app: plan

**Status (2026-12-11, evening):** his go of 11 Dec: "begin working on this, with a goal of providing me with a real
app at the end of th day". Built and checked on the emulator today: screen edges kept by the app (step 2); the switch
and its guards (step 3, except the CI build check and the emulator test); the core-only app (step 4, on Claude's picks
for Q2, Q4, Q5 until he answers; You shows Profile only); the no-internet retry; the lock-screen timer (step 7, Android;
no Stop button yet); a signed release build. Next: his install (H4), then step 5.

## His ask (2026-12-11, chat)

"take the core features of this product first, the quit tools, the time feature and front page etc., and get these
onto a phone. There must be some way for us to make sure everything stays the same on app and phone, i.e. no drifts,
but over time we will need to make some choices to make this happen, i.e. some things at the current moment will not
work well on the phone." Earlier asks (docs/tech/app.md): a real installed app; notifications when closed; a timer that
keeps counting "with the screen dark or the phone in a pocket"; "app must work for both" (Android and iPhone).

## What we build (plain words)

A real app for Android and iPhone, from the Play Store and the App Store. Inside, it shows the live site. So it looks
and works exactly like the site, and every site update reaches the app the same minute, without store review. On top,
the app adds only what a website cannot do: notifications when the app is closed, a timer on the lock screen, a proper
screen with no internet.

Tool: Capacitor 9 (Claude's pick; `@capacitor/core` 9.1.1 on npm, 2026-12-11). Rejected: rebuilding every screen in
Expo / React Native: two products to keep in step forever, the look drifts. Worth it only if users later say the app
feels slow.

## How we make sure the app never drifts from the site (Claude's design)

1. **One product, not two.** The app loads the live site. No screen is ever copied into the app. A fix to the site is a
   fix to the app, the same minute. (Only the no-internet page lives inside the app.)
2. **The app-only parts are few and listed.** Only things a website cannot do: notifications when closed, lock-screen
   timer, offline screen, app lock, widget, links that open the app. Each is in the table below; nothing else may differ.
3. **One switch, one place.** The app adds a mark to its browser name; before a page draws, `<html data-app>` is set
   (`src/native/appMode.ts`), and parts marked `WEB_ONLY` or `APP_ONLY` hide by CSS. No flicker, same page on the
   server. `tests/unit/native/appDifferences.test.ts` counts every use against `src/native/appDifferences.ts`; an
   unlisted one fails. `tests/e2e/app-mode.spec.ts` checks in a browser that the switch hides what it should.
4. **Tests run both.** The core pages are already tested at phone width on every ship. Added: a check that the app
   still builds, and a test on the emulator that the app opens, logs in (test account, test database) and shows the
   core pages.
5. **Old apps on people's phones.** The site changes daily, but the app part on a phone changes only when the user
   updates from the store. So the site asks the app "can you do X?" before using a phone feature, never "are you
   version 3?". If an app ever gets too old, it shows "Please update" instead of breaking.

| App-only part | Where | Why a website can't |
|---|---|---|
| No-internet screen, retries every 4 s | `mobile/www/offline.html` | the site can't load without internet |
| Screen edges: page between the clock and the gesture bar, light icons | `MainActivity.java` | a page can't paint the phone's bars |
| Running timer on the lock screen (live clock, silent; name hidden on a locked phone) | `TimerNoticePlugin.java`, fed by `src/native/AppTimerNotice.tsx` | a page can't post a notification that counts by itself |
| Site parts shown in only one of the two | `src/native/appDifferences.ts` (its own list, test-checked) | store rules (no selling) and the core-first app |

## Core first: what the first app holds (his ask; the exact list is Q4)

In: the front page, the quit tools, the Time Log, login and sign-up, You (settings), and the Black Box (the quit
tools' record of clean days and slips). Everything else stays on the website for now. Inside the app, Home and the
tab bar show only the core; another page still opens if a link leads there.

## Things that don't work the same on a phone (the choices he foresaw)

Found by reading the code on 2026-12-11; each has its fix in the steps.
- **Selling.** The front page's Life and Dating doors lead to a page with buy buttons. Apple and Google ban buy buttons
  for digital things in an app unless their own payment (and their cut) is used. Fix: inside the app, buy buttons are
  hidden (Q2). The quit tools' coaching offer is not live yet; Apple allows outside payment for live 1:1 sessions
  (rule 3.1.3(d)), not for coaching by messages.
- **Quit answers live in the browser only.** The app has its own memory, apart from the phone's browser, so a user who
  moves from site to app loses his quit date and answers. iPhones may also wipe that memory when the phone is full.
  Fix: B1 in `Plans/quit-finish.md` (his yes, 4 Dec), built before any tester gets the app.
- **Notifications.** Today's browser notifications don't arrive inside an app. Until step 6, app users get no
  reminders, and the Time Log's reminder says "only while the app is open".
- **Time Log.** The 2 Dec phone test found 119 real bugs (`Plans/time-log-fixes.md`). Batches 1-4 (wrong numbers,
  Pomodoro, taps, loading) go before testers; that plan waits for his Q1-Q6.
- **Top bar.** Pages draw under the phone's clock and battery. Fixed in the site (step 2).
- **Email links** (confirm sign-up, reset password) open the phone's browser, not the app. The user then logs in to the
  app by hand. Fixed by step 8 (app links).
- **Laptop-first pages** (life plan, scenarios, articles, backstage): not in the first app.
- **Quit flow redesign** (Quit Flow v5, `Plans/quit-finish.md`) is still a prototype. The app shows whatever is live, so
  no extra work; but store screenshots wait until the new flow is live.

## Steps

Android first: his phone is Android, and the build tools are on his PC.

1. **App shell, Android.** Done 2026-12-11: `capacitor.config.ts`, `mobile/android/`, icons from
   `mobile/make-icons.mjs`, test `tests/unit/mobile/capacitorConfig.test.ts`, no-internet page `mobile/www/offline.html`.
   Build: `cd mobile/android && JAVA_HOME=~/.local/jdk-21 ./gradlew assembleDebug`; signed release:
   `APP_SIGNING_PROPS=<properties file> ./gradlew assembleRelease` (key and its backups: private tech notes). Test phone: headless Pixel 7
   emulator (`phone.sh`, private tech notes; always `phone.sh stop` after).
2. **Room for the phone's top bar** (Claude). The site asks for full screen (`viewportFit: "cover"`,
   `app/layout.tsx`), so pages draw under the clock. Every page top and sticky bar keeps `env(safe-area-inset-top)`
   free, as `app/quit/layout.tsx` does. Browsers see no change. Each core page checked on the emulator.
   Found on the emulator 2026-12-11 (photos: front page, quit menu, quit nicotine, Craving now?, quit date, login,
   no-internet): the quit pages' "10K Days Quit" bar overlaps the page title; scrolled text runs under the clock; the
   clock and battery icons are dark on our dark background, so they are invisible (fix: light icons via the
   status-bar plugin); cards and the "Craving now?" bar touch the gesture bar (keep `env(safe-area-inset-bottom)`);
   the no-internet screen never reloads by itself, though its text says it will (the `online` event did not fire in
   40 s; add a retry every few seconds in `mobile/www/offline.html`). Back button and login page work.
3. **The drift guards** (Claude). `src/native/isApp.ts` (named in `capacitor.config.ts`, not written yet), the test that
   lists every place that asks it, the app-build check in CI, the emulator test. Built early, so every later step is
   guarded.
4. **Core-only app** (Claude, after Q2 and Q4). Inside the app: Home and the tab bar show the core list; buy buttons
   hidden; the front page per Q5.
5. **Before testers** (Claude). B1 (quit answers saved to the account) from the quit plan; Time Log batches 1-4 from
   `Plans/time-log-fixes.md`; the Time Log page stored for offline (today only the site's `public/sw.js` stores it).
6. **Notifications when closed** (Claude, after his Firebase step H3). The phone's own notification service next to
   today's browser ones: `src/notifications/pushService.ts` sends to both; `push_devices` learns which kind each
   device is (tested on the test database first).
7. **Timer on the lock screen, Android** (Claude). Built 2026-12-11: while a timer runs, a silent notification shows a
   live clock (the phone counts it). Still open: a Stop button in it, and a timer stopped on another device while the
   app is closed keeps counting there until the app is opened.
8. **Native extras** (Claude; also Apple's rule 4.2 against "just a website"): app lock with fingerprint (off by
   default; the app holds addiction and sex-life data), home-screen widget (days since quitting), links from email
   open the app, a small buzz on key taps.
9. **Play Store** (Claude prepares; he does H2, H5, H6). Store text and screenshots, privacy page (/privacy exists),
   the data-safety form (health, addiction and sex-life data: answered carefully), content rating. The signing key is
   backed up in two places: losing it means the app can never be updated.
10. **iPhone** (after Android is live). Same shell, built on GitHub's Mac machines (free for public repos), so no Mac
    to buy. Adds the iPhone lock-screen timer. Tested via Apple's TestFlight (Q3).

Rough effort (Claude's guess): steps 2-4 two or three sessions; step 5 is the quit plan's and Time Log plan's own work;
steps 6-8 a few sessions; Play Store about 3 weeks mostly waiting (H5); iPhone a few sessions plus Apple's review rounds.

## What he does, in order

- H1. Answer Q1-Q5 below (10 min).
- H2. **Costs money: Google Play account, $25 once.** Sign up and verify ID; only he can (30 min, then Google's wait).
- H3. Make a free Firebase project with his Google login; Claude gives click-by-click steps (10 min).
- H4. Install the test app on his Android from a file Claude sends (5 min, once).
- H5. Only if Q1 = personal account: 12 testers who keep the test app 14 days in a row (Google's rule for personal
  accounts made after Nov 2023, checked 2026-12-11). The biggest time cost on his side.
- H6. Approve the store page text and screenshots (on a review page).
- H7. **Costs money: Apple developer account, $99 a year.** Sign up and verify ID.

## Questions for him

1. **Q1. Store accounts as a company or as yourself?** Recommend: company, if 10K Days Club is registered (CVR). Then
   the stores show "10K Days Club", not your name, next to an app about porn and addiction, and Google's 12-testers
   rule does not apply. Needs a free D-U-N-S number (online, can take weeks). Cost if wrong: your name on the store page.
2. **Q2. Sell inside the app?** Recommend: no. The first app sells nothing; buy buttons are hidden in the app, payments
   stay on the website. Cost if wrong: store rejection, or Apple/Google take 15-30%.
3. **Q3. Who tests on an iPhone?** Recommend: one friend with an iPhone, for step 10 only.
4. **Q4. The first app's contents.** Recommend: front page, quit tools, Black Box, Time Log, login, You. The life plan
   tab hides in the app until the life arm is ready. Cost if wrong: one line in one list.
5. **Q5. What a logged-out user sees first in the app.** Recommend: the front page as today, but showing only the quit
   door (Life and Dating lead to pages that aren't in the app yet). Cost if wrong: one line.

## Risks

- R1. **Apple says "just a website" (rule 4.2).** Forum reports (2026) show such rejections even with native extras.
  Our answer: real notifications, lock-screen timer, offline screen, app lock, widget. Fallback: store the screens
  inside the app (a big job, only if needed).
- R2. **Google's 14-day test** sets the earliest Play Store date about 3 weeks after the first test build (H5).
- R3. **A broken ship breaks site and app at once.** The CI gates already stop most of that; that is the price of no drift.
