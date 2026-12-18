# The app: plan

**Status (2026-12-18, evening):** steps 3, 5b and 7's Stop button are built; 5b and the Stop button are not live yet.
- Step 5b (delete my account): a "Delete my account" button in You (site and app alike), a public page
  `/delete-account` for the Play Store's link, a running subscription ends first, and a bare list of deleted account
  numbers so a restored backup is cleaned again. Pull request #2 (branch `app-delete-account-pr`); its tests run on
  GitHub. Ships only after his word on Q6 (below) and his yes to add that list to the live database.
- Step 7's Stop button: branch `app-timer-stop`, shipping (GitHub's queue was long that evening).
- Step 3 (drift guards): on main; only the emulator test waits in GitHub's queue (branch `app-emu-ci`).
- Still to check on the emulator once the PC is free: delete a test account inside the app (test database); open
  `/delete-account` signed out inside the app; one Stop tap on the final Stop button version.
Also on main 2026-12-18: the iPhone shell, the home-screen widget, app lock, the store page drafts. Earlier
(2026-12-11): the core app, screen edges, the no-internet retry, the lock-screen timer (Android), a signed release
build. Next: his install (H4) and step 5.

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
| Account first: signed out, only sign-up, log in and privacy open | `src/native/appGate.ts`, applied in `proxy.ts` | his Q5 |

## Core first: what the first app holds (his Q4)

In: the quit tools, the 12 lies test (its own Home tile, "Beliefs"), the Time Log, Home, login and sign-up, You
(settings). No front page: the app opens on sign-up or Home (Q5). The Black Box is not on his list, so it has no
tile in the app. Everything else stays on the website for now. Inside the app, Home and the tab bar show only the
core; another page still opens if a link leads there. List: `src/native/appCore.ts`.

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
3. **The drift guards** (Claude). Built, so every later step is guarded. The switch is `isApp()` in
   `src/native/appMode.ts`, next to the rest of the switch (a separate `isApp.ts`, once planned, was not needed).
   `tests/unit/native/appDifferences.test.ts` lists every place outside `src/native/` that asks it. App-build checks
   on GitHub: `android-build.yml` and `ios-build.yml` (2026-12-18), on purpose never a required check, so a slow
   phone build never blocks the site. The emulator test on GitHub (`app-emulator.yml`, branch `app-emu-ci`) was
   shipping on 2026-12-18.
4. **Core-only app** (Claude, after Q2 and Q4). Inside the app: Home and the tab bar show the core list; buy buttons
   hidden; the front page per Q5.
5b. **Delete my account, inside the app** (Claude). Both stores refuse an app that lets people make an account
   but not delete it from inside the app (Apple rule 5.1.1(v), self-serve, no "email us"; Google also wants a web
   link that works without the app, entered in the Play data-safety form). Today the site has no way to delete an
   account. Build: a "Delete account" button in You (website and app alike), which removes the account and all its
   rows, plus a web page for the store link. Tested on the test database only; never run on a real account by Claude.
   Found 2026-12-11 (test-database schema): all 98 tables link back to the account with delete-together links
   (the life plan's through its plan), so removing the login removes every row; only error reports stay, without a
   name. The table-by-table proof: `tests/integration/db/userDataCascades.integration.test.ts` reads every table's
   links from the database itself, so a new table is checked the day it is made. Built 2026-12-18 (status line
   above). Q7 (backup copies) answered with his "take all your recommendations"; Q6 needs his word (below).
5. **Before testers** (Claude). B1 (quit answers saved to the account) from the quit plan; Time Log batches 1-4 from
   `Plans/time-log-fixes.md`; the Time Log page stored for offline (today only the site's `public/sw.js` stores it).
6. **Notifications when closed** (Claude, after his Firebase step H3). The phone's own notification service next to
   today's browser ones: `src/notifications/pushService.ts` sends to both; `push_devices` learns which kind each
   device is (tested on the test database first).
7. **Timer on the lock screen, Android** (Claude). Built 2026-12-11: while a timer runs, a silent notification shows a
   live clock (the phone counts it). Stop button built 2026-12-18 (branch `app-timer-stop`): it opens the app, which
   stops the timer the same way the web notification's Stop does. Still open: a timer stopped on another device while
   the app is closed keeps counting there until the app is opened (needs the phone's own notifications, step 6).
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

- H1. ~~Answer Q1-Q5~~ Done 2026-12-11.
- H1b. **Free: D-U-N-S number for the company** (Q1). Both stores need it for a company account. Check first
  whether the company already has one at dnb.com; else apply there, free (up to 30 days). Never pay a third party
  for it. The company's legal name and address must match the Google payments profile exactly.
- H2. **Costs money: Google Play account, $25 once.** As the company (Q1), after H1b. Only he can (30 min, then
  Google's wait).
- H3. Make a free Firebase project with his Google login; Claude gives click-by-click steps (10 min).
- H4. Install the test app on his Android from a file Claude sends (5 min, once).
- H5. ~~12 testers for 14 days~~ Not needed: Q1 = company account (that rule is for personal accounts only).
- H6. Approve the store page text and screenshots (on a review page).
- H7. **Costs money: Apple developer account, $99 a year.** As the company, with the same D-U-N-S number.

## His answers (2026-12-11, chat)

"for the app, q1, company, q2, no need to sell inside, q3 doesnt matter, q4 quit tools, beliefs, time feature,
dashboard, you can make placeholders. q5, if they install, they have to make an account, i guess."
- Q1 store accounts: as the company. Needs the D-U-N-S number (H1b); removes Google's 12-testers rule (H5).
- Q2 selling: none inside the app. Built: buy buttons and the Prices link hide in the app.
- Q3 iPhone tester: open, no preference.
- Q4 contents: quit tools, beliefs, Time Log, Home ("dashboard"). Built. "Placeholders" read by Claude as: where
  a core part is not ready, a stand-in is fine. So "Beliefs" opens the 12 lies test until our own belief tool is
  live, then the tile moves to it (one line in `components/navTabs.ts`).
- Q5 first screen: an account first. Built: in the app the front page goes to sign-up (or Home when signed in),
  and every page but sign-up, log in and privacy asks for one. This makes step 5b (delete account) required.

## Open questions

6. **Q6. Delete account while paying: needs his word.** The built code follows the recommendation: deleting the
   account ends the Stripe subscription that same moment, no refund, and the screen says so before the last tap. One
   session read his "Take all your recommendations" (2026-12-18, 18:52) as a yes to this; his message to a later
   session the same evening says Q6 stays open. Step 5b ships only after he says which. Other choice: refund the
   unused days. Cost if wrong: a deleted user keeps being charged (complaints, chargebacks), or loses days he paid for.

## Risks

- R1. **Apple says "just a website" (rule 4.2).** Forum reports (2026) show such rejections even with native extras.
  Our answer: real notifications, lock-screen timer, offline screen, app lock, widget. Fallback: store the screens
  inside the app (a big job, only if needed).
- R2. **Google's 14-day test** sets the earliest Play Store date about 3 weeks after the first test build (H5).
- R4. **Sign-up email opens the phone's browser** (until step 8). A new user signs up in the app, confirms in the
  browser, then must come back and log in in the app. Expect some to drop off here; step 8 removes it.
- R3. **A broken ship breaks site and app at once.** The CI gates already stop most of that; that is the price of no drift.
