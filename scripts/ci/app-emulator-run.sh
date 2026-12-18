#!/bin/bash
# Runs INSIDE the emulator step of .github/workflows/app-emulator.yml, once the
# emulator has booted: opens the machine's ports to the emulator, installs the
# debug app and runs tests/app-emulator against it.
#
# Needs from the job: E2E_STACK_ENV (the test backend), APP_URL (the site, as
# the emulator sees it), APP_SERVER_PID (to stop the site for the no-internet
# check) and the debug app built with CAP_SERVER_URL=$APP_URL.

set -euo pipefail

mkdir -p app-emulator-results

# What the app said about itself, kept when anything below fails.
save_log() {
  adb logcat -d -t 600 -s Capacitor Capacitor/Console chromium AndroidRuntime > app-emulator-results/logcat.txt 2>&1 || true
}
trap save_log EXIT

# The emulator's 127.0.0.1 is the emulator itself. `adb reverse` makes the
# site's port, and the test backend's port (the page's own login calls go to
# it), answer there with the machine's servers.
site_port="$(node -p 'new URL(process.env.APP_URL).port')"
backend_port="$(node -p 'new URL(JSON.parse(process.env.E2E_STACK_ENV).API_URL).port')"
adb reverse "tcp:${site_port}" "tcp:${site_port}"
adb reverse "tcp:${backend_port}" "tcp:${backend_port}"

adb install -r mobile/android/app/build/outputs/apk/debug/app-debug.apk

npx playwright test --config tests/app-emulator/playwright.config.ts
