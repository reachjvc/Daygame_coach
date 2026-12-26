# The app: plan

**Status (2026-12-18, evening):** his word that day: "Take all your recommendations, as i am not reading it on an
ongoing basis." Built that day (one combined ship, branch `app-train`): the iPhone app (simulator, built on GitHub's
Mac machines), the home-screen day widget (Android and iPhone), the app lock (Android and iPhone), the Stop button in the
lock-screen timer (Android) and the iPhone lock-screen timer, email links that open the app, download buttons that
save to the phone, "Please update", a small buzz, the Time Log with no internet, three GitHub checks (Android build,
iPhone build, the real app on an emulator), Time Log fix batches 1-4, safety fixes (no cloud backup of app data, the
site can't be framed), the privacy page's app section, store drafts in `mobile/store/`, delete my account (step 5b,
live 2026-12-19 with its list of deleted accounts, his yes and his Q6 answer).
Waiting: notifications when closed (step 6; branch `app-push`, newer on `app19-push` with generic words and the
BRAND name; waits for his Firebase step H3).
2026-12-19: his ask "the version that should go live (of the site too) should be smaller": the site and the app are now
the launch site (quit tools + Time Log); the rest stays built and opens only for his account (see "Launch scope").
His steps, in order, on one page: https://claude.ai/artifact/THXNGaHrimV1htzVcJYQXU (D-U-N-S first: up to 30 days).
Store review page: https://claude.ai/artifact/BKKZPpsuGmngeJAS2cnRxQ.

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
   The site reaches a native part only through `src/native/nativePart.ts` (asks first; nothing on the website, in an
   older app or on an iPhone that lacks the part); each part has the same name and calls on Android and iPhone
   (`nativePartsAreSafe.test.ts`, `iosExtension.test.ts`).
3. **One switch, one place.** The app adds a mark to its browser name; before a page draws, `<html data-app>` is set
   (`src/native/appMode.ts`), and parts marked `WEB_ONLY` or `APP_ONLY` hide by CSS. No flicker, same page on the
   server. `tests/unit/native/appDifferences.test.ts` counts every use against `src/native/appDifferences.ts`; an
   unlisted one fails. `tests/e2e/app-mode.spec.ts` checks in a browser that the switch hides what it should.
4. **Tests run both.** The core pages are already tested at phone width on every ship. Built 2026-12-18, never
   required for a ship: `android-build.yml`, `ios-build.yml` (also Swift tests of the widget), and `app-emulator.yml`
   (the real app on an emulator against the CI's test database: sign-up, log in, Home's core tiles, /quit, Time Log,
   no-internet screen; nightly and on app changes; `tests/app-emulator/`). Their rules: `appBuildWorkflows.test.ts`.
   The iPhone runs are free only while the repo is public. If Home's core list changes, update `app.spec.ts` with it.
5. **Old apps on people's phones.** The site changes daily, but the app part on a phone changes only when the user
   updates from the store. So the site asks the app "can you do X?" before using a phone feature, never "are you
   version 3?". If an app ever gets too old, it shows "Please update" instead of breaking: `MIN_APP_BUILD` in
   `src/native/appVersion.ts` (now 2 = today's build). Raise it only when the site really breaks for older apps, and
   only after the newer app is live in the store.

| App-only part | Where | Why a website can't |
|---|---|---|
| No-internet screen, retries every 4 s | `mobile/www/offline.html` | the site can't load without internet |
| Screen edges: page between the clock and the gesture bar, light icons | `MainActivity.java` | a page can't paint the phone's bars |
| Back button: one step back in the site; on Home, behind the lock cover and on the no-internet page it leaves the app (found 2026-12-19: on Home it did nothing) | `MainActivity.java`, `BackStep.java` (`BackStepTest`) | a page can't read the phone's Back button or leave the app |
| Running timer on the lock screen (live clock, silent; name hidden on a locked phone), Stop button (opens the app, stamped with the tap time, dropped after 5 min) | `TimerNoticePlugin.java`, fed by `src/native/AppTimerNotice.tsx` and `stopFromNotice.ts`; iPhone: Live Activity in `mobile/ios/App/QuitWidget/`, `TimerNoticePlugin.swift`, rules in `QuitShared/TimerRules.swift` (Stop is a link that opens the app; the app renews the activity before the phone's 8-hour end) | a page can't post a notification that counts by itself |
| Home-screen widget "DAY n" (no addiction name; tap opens /quit; counts offline) | `QuitWidgetPlugin.java`, `QuitWidgetProvider.java`; iPhone: WidgetKit in `mobile/ios/App/QuitWidget/`; fed by `public/app-widget.js` (reads `start` in the quit page's `qf4` answers; rebuilds of `public/quit-tool.html` must keep its script tag) | a page can't draw on the home screen |
| App lock, off by default (phone's own unlock; on open and after 60 s away; native cover; recent-apps picture hidden; setting on the phone only) | `AppLockPlugin.java`; iPhone: `AppLockPlugin.swift` (Face ID, passcode as fallback); switch `src/settings/components/AppLockRow.tsx` | a page can't ask for the phone's unlock or hide itself before it loads |
| Email links open the app (`https://10kdaysclub.com/auth/confirm` only) | `public/.well-known/assetlinks.json`, `AppLink.java`, manifest | Android hands a link to an app only if the site vouches for it |
| Download buttons save to Downloads | `FileSavePlugin.java`, `src/native/AppDownloads.tsx` | the app's web view has no downloads |
| "Please update" wall, small buzz on Time Log start/stop | `src/native/AppUpdateGate.tsx`, `BuzzPlugin.java`, `src/native/buzz.ts` | a page can't read the app's build or the phone's touch feedback |
| Small buzz on the quit tool's key moments: craving ridden out (strong), slip saved (light), milestone day 1, 7, 14, 30, 60, 90, 180, 365 (strong, once each) | `public/app-buzz.js` (only looks at the quit page's `qf4` answers; rebuilds of `public/quit-tool.html` must keep its script tag, `tests/unit/quit/appBuzz.test.ts` fails if lost), same `BuzzPlugin.java`; iPhone: not yet | a page can't read the phone's touch feedback |
| Site parts shown in only one of the two | `src/native/appDifferences.ts` (its own list, test-checked) | store rules (no selling) and the core-first app |
| Account first: signed out, only sign-up, log in and privacy open | `src/native/appGate.ts`, applied in `proxy.ts` | his Q5 |
| Pages that sell, show prices or need a paid plan show a plain "Not available in the app" screen, no buy wording | `src/native/appGate.ts`, applied in `proxy.ts`; screen `app/(app)/web-only/page.tsx` | his Q2: store rules forbid selling or steering to a purchase in the app |

## Launch scope: what the site and the app hold (his Q4; his ask 2026-12-19)

His words (2026-12-19): "I only really expect the quit tools and time feature to be there, for now ... the version that
should go live (of the site too) should be smaller than the current version of the site", without throwing work away.
In, for everyone, site and app: the front page (one button, to the quit tools), the quit tools (the belief test is inside them), the
Time Log, Home, You (Profile only), sign-up and log in, privacy, delete account. No front page in the app: it opens on
sign-up or Home (Q5). Out: Plan, Training, The Field, the audit, Procrastination, Black Box, All tools, Life, Dating
and its tools, Prices, Articles, Backstage, the lab, admin. They stay in the code with their tests; a visitor asking
for one lands on Home (signed in) or the front page (signed out).
- The list: `src/shared/siteScope.ts` (`LAUNCH_PAGES`, a list of what is in, so a new page starts hidden;
  `LAUNCH_TOOLS` for Home's tiles). The proxy refuses the rest; links to it carry `FULL_ONLY` and hide by CSS.
- Who sees everything: the account ids in the server setting `FULL_SITE_ACCOUNTS` (Vercel; his account only; never in
  the repo). They switch between their view and a visitor's with the tab on the left edge. The app is the launch site for every account.
- Tests see the whole site (`SITE_SCOPE=full` on the test servers); `tests/e2e/launch-scope.spec.ts` checks the launch
  site a visitor sees (Home's two tiles, no link out of scope, hidden pages send you on); the live check after each
  deploy checks Life, Dating and Prices send a stranger to the front page.
- To bring a part back for everyone: add its address to `LAUNCH_PAGES` (and its tool id to `LAUNCH_TOOLS` for a Home
  tile), and take `FULL_ONLY` off its links.

## Things that don't work the same on a phone (the choices he foresaw)

Found by reading the code on 2026-12-11; each has its fix in the steps.
- **Selling.** The Life and Dating pages (off the front page since 2026-12-26) lead to a page with buy buttons. Apple and Google ban buy buttons
  for digital things in an app unless their own payment (and their cut) is used. Fix: inside the app, buy buttons are
  hidden (Q2). Also, a member who paid on the website cannot open a paid or price page inside the app: Prices, Life,
  Dating, Scenarios, Ask Coach and Inner Game show a plain "Not available in the app" screen with a way
  back Home and no word about buying (`src/native/appGate.ts`, `app/(app)/web-only`; a test finds any new paid page in
  the code). The quit tools' coaching offer is not live yet; Apple allows outside payment for live 1:1 sessions
  (rule 3.1.3(d)), not for coaching by messages.
- **Quit answers.** Since 2026-12-17 the live quit page saves every answer to the database (`quit_answers`), so a
  user who moves from site to app keeps them (B1 in `Plans/quit-finish.md`).
- **Notifications.** Today's browser notifications don't arrive inside an app. Until step 6, app users get no
  reminders, and the Time Log's reminder says "only while the app is open".
- **Time Log.** The 2 Dec phone test found 119 real bugs (`Plans/time-log-fixes.md`). Batches 1-4 built 2026-12-18
  (his Q1, Q2, Q4-Q6 = Claude's recommendations; Q3 untouched).
- **Top bar.** Pages draw under the phone's clock and battery. Fixed in the site (step 2).
- **Email links.** Sign-up and reset emails now carry a token link to the site (`/auth/confirm?token_hash=…&type=email|recovery`),
  which works in any browser, in the mail app, and in the app (step 8). Built 2026-12-19: `recovery` is accepted in
  `CONFIRM_TOKEN_TYPES` (`src/shared/confirmLink.ts`); a reset link always ends on the set-a-new-password page; a link of
  any other kind (magic link, invite, address change) is refused; a failed link says why ("expired" only when the auth
  service said so; wrong browser, busy service and unknown cause have their own words). Proved by unit tests
  (`confirmLink.test.ts`, `confirmRoute.test.ts`) and `tests/e2e/password-reset.spec.ts` (reset link opened in a fresh
  browser; used-up link; refused link types). Emails already in inboxes (old `?code=` links) still open, in the browser
  that asked. **Live:** sign-up email since 2026-12-18, reset email since 2026-12-19 (see "Live step" below).

  Mail scanners (fixed 2026-12-19, found in review): a token link used to be used up by a plain page visit, so a work
  mail scanner that opens links first (Outlook safe links and the like) could burn it and the person saw "expired". Now
  a visit to `/auth/confirm?token_hash=…` checks nothing: it shows a small page ("Confirm your email" or "Set a new
  password") with one Continue button (`app/auth/confirm/continue/page.tsx`), and the link is checked only on that tap
  (a form post to `/auth/confirm`, same-site only). Old `?code=` links still check on the visit. The app opens
  `/auth/confirm` through the Android App Link and lands on the same page. Proved by `confirmRoute.test.ts`,
  `appGate*.test.ts`, and `password-reset.spec.ts` (a plain visit leaves the link unused; a second visit and a tap
  still works).

  Resend (2026-12-19): the resent confirmation email uses the same token link, so its link signs the account in; the
  old "known bug" mark on that test is gone and the test asserts it. Why it looked flaky: the test's account lacked the
  sign-up box's yes (so a signed-in page stopped on the one-time consent ask), the Continue tap had a 5 s limit that a
  cold dev server overran, and the email's link always names `localhost:3200`, so a run on another address opened it on
  whatever else answered there. All three fixed in the test helpers.

  **Live step: done.** Checked 2026-12-19 by reading the live auth settings: the sign-up template already matched
  `confirm-signup.html` (live since 18 Dec); with his yes Claude sent `recovery.html` the same day (only that one setting
  changed); Site URL and the redirect list were already right. The old reset template is kept outside the repo
  (`~/.cache/daygame-research/email-templates-backup/`); sending it back as `mailer_templates_recovery_content` undoes
  the switch. Still open: his own check, one fresh sign-up and one reset, each link opened in a second browser.
  How it is done, for a future template change: order matters: code first, then the two templates, or a new email would point at a page that does not know it yet.
  1. Confirm email. Subject `Confirm Your Signup`, body = `supabase/templates/confirm-signup.html`. Its link:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&redirect_to={{ .RedirectTo }}`
  2. Reset email. Subject `Reset Your Password`, body = `supabase/templates/recovery.html`. Its link:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&redirect_to={{ .RedirectTo }}`
  3. Site URL exactly `https://10kdaysclub.com` (no slash, no `www`). The allowed redirect list keeps `https://10kdaysclub.com/**`
     (check it is there: without it Supabase drops the sign-up's `next=/quit`).
  By hand: Supabase dashboard, Authentication, Emails (templates) and URL Configuration. By Claude: PATCH
  `/v1/projects/<ref>/config/auth` with `mailer_subjects_confirmation`, `mailer_templates_confirmation_content`,
  `mailer_subjects_recovery`, `mailer_templates_recovery_content`, `site_url` (the files are the source; the dashboard copy is not).
  Check afterwards: sign up and reset with a fresh address, open each emailed link in a second browser.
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
3. **The drift guards** (Claude). Done: the switch (`src/native/appMode.ts`), the test that lists every place that
   uses it, the build checks and the emulator test (drift rule 4, built 2026-12-18).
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
   above). Q7 (backup copies) answered with his "take all your recommendations"; Q6 answered 2026-12-19 (below). Live 2026-12-19.
5. **Before testers** (Claude). B1 done (2026-12-17). Time Log batches 1-4 built 2026-12-18; skipped there: the phone
   clock jump (v3-r3-09, needs a design choice in the sync core). Time Log with no internet in the app:
   the site's service worker runs inside the app; the no-internet page offers "Open Time Log" (built 2026-12-18).
   Proven on the emulator 2026-12-19 (debug app, production site, test database; `tests/app-emulator/offline-time-log.spec.ts`,
   manual): the Time Log opens signed in and its offline copy is stored; with no internet a timer starts, runs and
   stops in the open page, and a timer started offline survives closing the app and opening it cold through the
   no-internet page's "Open Time Log". Sync back online: proven 2026-12-19, 3 of 3 full runs green (both entries on the account
   once, right length). The "You have been signed out" seen earlier was the login being lost: the phone's WebView writes
   new cookies to disk only about every 30 seconds, so an app closed sooner after a login opened again signed out (also
   when closed the normal way: a cookie set just before Home and a kill was lost 3 of 3, kept 5 of 5 with the fix). Fix:
   `MainActivity.onPause` writes the cookies the moment the app leaves the screen. Same proof without the fix: signed
   out in 2 of 3 runs. Guarded in CI by `app.spec.ts` ("closed right after the login..."), which fails on the old app.
   A kill while the app is on screen (a crash) can still lose a login made in the last 30 s. iPhone not checked.
6. **Notifications when closed** (Claude, after his Firebase step H3). Built 2026-12-18 on branch `app-push`, not on
   main: `AppPushPlugin.java`, `AppPushService.java`, `src/native/appPush.ts`, `src/notifications/fcmSender.ts`,
   migration `20261218120000_push_devices_kind.sql`. Before it ships: send generic text to phones (Google can read
   Firebase messages; the timer alert carries the timer's name), add `refuseCrossSite` to
   `app/api/notifications/app-device`. After H3: his yes to the migration, apply it, `google-services.json` into
   `mobile/android/app/` (never in the repo), `FIREBASE_SERVICE_ACCOUNT` in Vercel only after the migration, rebuild,
   test on his phone. The privacy page and data-safety answers gain the push lines then.
7. **Timer on the lock screen** (Claude). Android built 2026-12-11, Stop button 2026-12-18 (on a locked phone Android
   asks for the unlock first). iPhone: Live Activity built 2026-12-18 (lock screen shows only "Timer running" and the
   clock); Stop button and the 8-hour fix built 2026-12-19 (Claude's picks): Stop is a link that opens the app (works
   from iOS 16.2, needs no Apple account or extra permission, same as Android: opens the app, tap time stamped,
   dropped after 5 min, a secret in the link so no other app or web page can stop the timer; an App Intent button
   would stop it without opening the app but needs iOS 17 and extra wiring, later if wanted). The phone ends a
   Live Activity after 8 hours: whenever the app is open it replaces one older than 7 hours (same timer, same start
   time), and one nobody renewed shows "Open the app" instead of a clock for its last 10 minutes. The timer
   itself never stops. Not yet seen on a real iPhone (the simulator has no Live Activities on the lock screen).
   Still open: a timer stopped on another device while the app is closed keeps counting until the app is
   opened (needs step 6).
8. **Native extras** (Claude; also Apple's rule 4.2 against "just a website"). Built 2026-12-18: app lock (Android;
   fingerprint itself still to try on his phone; iPhone too, same switch and same name, checked on GitHub's simulator
   with Face ID, not on a real iPhone), home-screen widget (Android and iPhone), email links open the app,
   buzz on Time Log start and stop; buzz on the quit tool (craving ridden out, slip saved, milestone days) built
   2026-12-19 as a separate script that survives rebuilds of the quit page. Open: iPhone buzz (the buzz part does not
   exist there yet); add Google Play's signing key to `assetlinks.json` once the Play account exists, then check
   `pm verify-app-links` on a phone.
9. **Play Store** (Claude prepares; he does H2, H6). Drafts in `mobile/store/` (listing, data safety, content rating,
   icon, feature graphic, 6 screenshots from a phone-size browser, not the emulator), guarded by `storeListing.test.ts`;
   review page in the status line. The signing key is backed up in two places: losing it means the app can never be
   updated. Before submitting (checked 2026-12-19, store session):
   - **Answers match what is live: done.** Every claim was checked against the code and the live site (delete page and
     button live; privacy page no longer a draft). Fixed: App interactions and Device IDs now say No (the step counter
     stores nothing; notifications when closed are not built; a test flips the Device IDs row the day `appPush.ts`
     arrives); the permission list is the real one; the exact-alarm permission a plugin brought is removed from the
     build (Google allows it only for alarm and calendar apps; `androidManifest.test.ts`). Not verifiable from code:
     the content ratings' wording of Google's questions (only visible inside Play Console), whether outside links in
     the app open in the phone's browser, and the AI features being unreachable in the app (true since 2026-12-19: the
     app is the launch site and the server refuses every other page). The privacy page's "the site counts it" line says more than the code does.
   - **"18 or older": already true.** Sign-up has said "You must be 18 or older to make an account." under the button
     since the consent change (`AGE_LINE`, live). Claude's pick: keep the line, no extra tick (Google asks for the
     audience setting, not a tick); `signUpAgeLine.test.tsx` guards it.
   - **Reviewer test account: plan, not made.** Google's reviewers need a login that works (Play Console, App access).
     One account, `play-review@` plus an address he controls (any inbox he can open once, for the confirm link), full
     name "Play Reviewer", a long password Claude generates and keeps in the private tech notes; he pastes it into App
     access. It is made on the live site, so only with his yes: he signs up in the app or on the site and ticks the
     save box; with his yes Claude then signs in on a headless browser and fills it through the normal screens (no
     direct database writes): quit nicotine, cigarettes, a rough spend, a quit date 5 days back, beliefs rated, one
     Time Log project with 3 entries, no real words. Kept out of real stats: the fixed `play-review@` prefix (every
     user count or email list must leave it out; nothing else exists to exclude it), never a paying account, never in
     emails. Risk: a reviewer may tap Delete my account; the App access note says "please do not delete this account",
     and Claude logs in with it before each submission and each update. Apple (step 10) can reuse it.
   - **Screenshots: waiting.** The 6 drafts already show today's quit flow (map, Craving now?). Retaking on the
     emulator waits until he marks "Tools for quitting" done (`Plans/quit-finish.md`: round 7 marks unread, the Why and
     belief screens still change). Then: local test-database server, debug app on the emulator, demo data, same 6 shots.
   - **His part:** H2 (account), H6 (approve text and shots), his yes for the reviewer account, then paste the
     answers from `mobile/store/` into Play Console.
10. **iPhone** (after Android is live). Built 2026-12-18 up to the simulator: `mobile/ios` (Swift Package Manager),
    widget and Live Activity, on GitHub's Mac machines. Needs his Apple account (H7): App Group
    `group.com.tenkdaysclub.app`, app ids `com.tenkdaysclub.app` and `com.tenkdaysclub.app.QuitWidget`, two signing
    profiles. Tested via Apple's TestFlight (Q3). 2026-12-19: app lock and the lock-screen timer's Stop button and
    8-hour renewal are in the iPhone app too (steps 7 and 8); iPhone only, no iPad, for version 1.0. Left for the Apple
    account: signing, TestFlight, and seeing the Live Activity, Face ID and the widget on a real iPhone.
    App Store drafts (listing, App Privacy answers, review notes with the rule 4.2 case, age rating, screenshot sizes)
    are in `mobile/store/ios/`, guarded by `iosStoreListing.test.ts`. Blockers that need him: a support email, reviewer accounts, the company name.

Rough effort (Claude's guess): steps 2-4 two or three sessions; step 5 is the quit plan's and Time Log plan's own work;
steps 6-8 a few sessions; Play Store about 3 weeks mostly waiting (H5); iPhone a few sessions plus Apple's review rounds.

## What he does, in order

The live list with his ticks is the business open-loops page (`~/research/private-docs/business/README.md`, top);
the steps below are its history.

- H1. ~~Answer Q1-Q5~~ Done 2026-12-11.
- H1a. **Free: register the business (CVR) on virk.dk with MitID** (2026-12-22: no CVR on record; he is a sole trader).
  Apple (checked 2026-12-22, developer.apple.com/support/D-U-N-S): a sole trader enrolls as an individual, his own name
  as seller; a company name there needs an ApS. Google's company account needs only a D-U-N-S number.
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

6. **Q6. Delete account while paying: answered.** His answer (2026-12-19): "End now, no refund". Deleting the account
   ends the Stripe subscription that same moment, no refund, and the screen says so before the last tap (as built).

## Risks

- R1. **Apple says "just a website" (rule 4.2).** Forum reports (2026) show such rejections even with native extras.
  Our answer: real notifications, lock-screen timer, offline screen, app lock, widget. Fallback: store the screens
  inside the app (a big job, only if needed).
- R2. **Google's 14-day test** sets the earliest Play Store date about 3 weeks after the first test build (H5).
- R4. **Sign-up email opens the phone's browser** (the email side is done 2026-12-19; on Android the link opens the app only once Play's signing key is in `assetlinks.json`, step 8). A new user signs up in the app, confirms in the
  browser, then must come back and log in in the app. Expect some to drop off here; step 8 removes it.
- R3. **A broken ship breaks site and app at once.** The CI gates already stop most of that; that is the price of no drift.
