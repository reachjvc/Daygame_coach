# The app

Linked from `docs/tech.md`. The app is "one of the next big priorities" (his CLAUDE.md). Android app shell built 2026-12-11 (opens the live site).

- What it must do (his examples, 2026-09-26): a real installed app; notifications arrive when it is closed; a timer runs
  "with the screen dark or the phone in a pocket while it keeps counting". Build for the app from the start, so login is not built twice.
- "I carry an android, app must work for both" (2026-11-28). His Android is the test device.
- "take the core features of this product first, the quit tools, the time feature and front page etc. ... make sure
  everything stays the same on app and phone, i.e. no drifts" (2026-12-11).
- Plan: `Plans/app.md`. Capacitor shell around the live site, Android first, core pages first; how drift is prevented
  is its own section there. Expo rebuild rejected (two products, look drifts). The AWS plan was withdrawn on 2026-11-21.
- iPhone shell since 2026-12-18 (`mobile/ios`), built only on GitHub's Mac machines: free while the repo is public;
  switch `ios-build.yml` off first if it ever goes private. Every app part and where it lives: the table in `Plans/app.md`.
- Traps (Claude): a debug build in a fresh worktree needs `ANDROID_HOME=~/Android` (or `local.properties`); `npx cap
  sync` rewrites `capacitor.settings.gradle`, `tsconfig.json` and the manifest, so revert what you did not mean to
  change. The widget reads `start` in the quit page's saved `qf4` answers (`public/app-widget.js`): if the quit page
  renames them, change that file too. The quit buzz (`public/app-buzz.js`) reads `crav`, `at` ("slip" then "slipdone") and `start` in the same answers: if the quit page renames them or its slip screens, change that file and `tests/unit/quit/appBuzz.test.ts`. Both scripts' tags are added by the private build (`quit-tool-live/build_public.py`, see `Plans/quit-finish.md`). The app lock's setting lives on the phone only, never in the account.
- Many ships at once jam GitHub (about 20 jobs run at a time, and each landing restarts every other ship). For a
  multi-session push, collect the branches and ship them as one combined change (2026-12-18).
- Time Log with no internet, run on the emulator 2026-12-19 (Claude): `tests/app-emulator/offline-time-log.spec.ts`, run by hand with
  `OFFLINE_PROOF=1` (its top comment says how to build for it). Traps found: `adb reverse` survives airplane mode, so a test
  must also remove the two ports and switch the open page's network off; the debug app's no-internet page opens the LIVE
  site's Time Log unless its built copy is changed to the local site; a page killed within a few seconds of a change can lose
  it (the browser writes to disk late); a phone's WebView keeps the previous account's Time Log copy unless `pm clear`.
  The "Signed out" after the cold start was the login cookie not yet on disk; fixed by `MainActivity.onPause` (step 5 in
  `Plans/app.md`), and the spec now closes the app as a person does (Home, then the kill): 3 of 3 green on 2026-12-19. The
  other flake (the app's page not found 60 s after `pm clear` + start) did not show in 6 runs that day. It stays manual
  (it needs a production build and the patched no-internet page).
