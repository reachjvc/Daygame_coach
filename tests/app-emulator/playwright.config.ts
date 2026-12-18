import { defineConfig } from '@playwright/test'

/**
 * THE APP ON AN EMULATOR (Plans/app.md, step 3; .github/workflows/app-emulator.yml).
 *
 * Not part of the browser suite: playwright.config.ts looks only in tests/e2e,
 * and this file is run by scripts/ci/app-emulator-run.sh, in the CI job that
 * has a booted emulator, the debug app installed and the site running against
 * the CI's own test backend. There is no web server here and no browser to
 * install: the "browser" is the app's own WebView on the emulator.
 *
 * One worker: there is one phone. The checks run in order on it.
 */
export default defineConfig({
  testDir: '.',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  reporter: [['list']],
  outputDir: '../../app-emulator-results/playwright',
})
