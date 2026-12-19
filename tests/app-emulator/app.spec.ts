import { _android as android, expect, test, type AndroidDevice, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fillSecret } from '../e2e/helpers/secret'
import { SELECTORS } from '../e2e/helpers/selectors'
import { stackAdmin } from '../e2e/fixtures/stack'
import { ROUTES } from '@/src/shared/routes'

/**
 * THE REAL APP, ON A REAL (VIRTUAL) PHONE: does it open and show the core pages?
 * (Plans/app.md, step 3: "a test on the emulator that the app opens, logs in
 * (test account, test database) and shows the core pages".)
 *
 * The app is the debug build, whose WebView can be driven from outside
 * (Capacitor turns that on for debug builds). Playwright's Android support
 * connects to it, so each check below reads the page the way the e2e specs do,
 * but inside the installed app, with the app's own browser name, so the site
 * answers as it does to a phone (src/native/appMode.ts). The site and the
 * database are the CI job's own throwaway ones; the account is made here.
 *
 * The checks share one phone and one login, so they run in order: the first
 * opens the app signed out, the second logs in, and the rest read what the
 * logged-in app shows. The last one stops the site, so it stays last.
 */
const PACKAGE = 'com.tenkdaysclub.app'
const SITE = process.env.APP_URL
const PICTURES = path.resolve(__dirname, '../../app-emulator-results/pictures')

test.describe.configure({ mode: 'serial' })

let device: AndroidDevice
let page: Page
let account: { email: string; password: string }

/** The site's address as the app sees it. */
function url(route: string): string {
  if (!SITE) throw new Error('APP_URL is unset: it names the site the app was built to open (scripts/ci/app-emulator-run.sh).')
  return new URL(route, SITE).toString()
}

/** Opens the app from nothing, and returns the page inside it. */
async function openApp(): Promise<Page> {
  await device.shell(`am force-stop ${PACKAGE}`)
  await device.shell(`am start -n ${PACKAGE}/.MainActivity`)
  const webView = await device.webView({ pkg: PACKAGE }, { timeout: 60_000 })
  return webView.page()
}

/** A picture of the whole phone screen, system bars included. */
async function picture(name: string): Promise<void> {
  mkdirSync(PICTURES, { recursive: true })
  await device.screenshot({ path: path.join(PICTURES, `${name}.png`) })
}

test.beforeAll(async () => {
  const devices = await android.devices()
  if (devices.length === 0) throw new Error('No emulator is connected (adb devices is empty).')
  device = devices[0]

  // A confirmed account in the CI's own test backend (never the live one:
  // stackAdmin() reads E2E_STACK_ENV, which names the throwaway stack).
  const created = { email: `app-emulator-${randomUUID()}@test.local`, password: randomUUID() }
  const { data, error } = await stackAdmin().auth.admin.createUser({ ...created, email_confirm: true })
  if (error || !data.user) throw new Error(`could not create the test account: ${error?.message}`)
  // Every new account has said yes on the sign-up page (`site-v1`); without it
  // the one-time ask (src/profile/components/ConsentGate.tsx) stands in front of
  // Home. Recorded the way tests/e2e/fixtures/test.ts does.
  const yes = await stackAdmin().rpc('give_consent', { p_user: data.user.id, p_wording: 'site-v1' })
  if (yes.error) throw new Error(`could not record the test account's yes: ${yes.error.message}`)
  account = created

  page = await openApp()
})

// eslint-disable-next-line no-empty-pattern -- Playwright needs the destructuring pattern, even empty
test.afterEach(async ({}, testInfo) => {
  await picture(`${testInfo.status === 'passed' ? 'ok' : 'FAILED'}-${testInfo.title.replace(/\W+/g, '-').slice(0, 60)}`)
})

test.afterAll(async () => {
  await device?.close()
})

test('the app opens on sign-up, with the app switch on', async () => {
  // Signed out, the app's front page is sign-up (his Q5, src/native/appGate.ts).
  await expect(page.getByTestId('signup-form')).toBeVisible()
  // The mark the app adds to its browser name turned the switch on before the page drew.
  await expect(page.locator('html')).toHaveAttribute('data-app', '')
})

test('log in with the test account reaches Home', async () => {
  await page.goto(url('/auth/login'))
  await page.getByTestId(SELECTORS.auth.emailInput).fill(account.email)
  await fillSecret(page.getByTestId(SELECTORS.auth.passwordInput), account.password)
  await page.getByTestId(SELECTORS.auth.submitButton).click()
  await expect(page).toHaveURL(new RegExp(`${ROUTES.dashboard}$`))
  await expect(page.getByTestId(SELECTORS.dashboard.content)).toBeVisible()
})

test('closed right after the login, the app opens again still signed in', async () => {
  // Found on the emulator 2026-12-19: the WebView writes new cookies (the login)
  // to disk only about every 30 seconds, so an app closed sooner opened again
  // signed out. MainActivity.onPause now writes them. This runs straight after
  // the login above, well inside those 30 seconds. Closed the way a person does:
  // the app leaves the screen, then Android ends it.
  await device.shell('input keyevent KEYCODE_HOME')
  await expect
    .poll(async () => (await device.shell('dumpsys activity activities | grep topResumedActivity')).toString(), {
      message: 'the app is still in front after Home',
      timeout: 15_000,
    })
    .not.toContain(PACKAGE)
  page = await openApp()
  await page.goto(url(ROUTES.dashboard))
  await expect(page.getByTestId(SELECTORS.dashboard.content)).toBeVisible()
})

test('Home shows only the core tiles: Tools for quitting and Time Log', async () => {
  await page.goto(url(ROUTES.dashboard))
  const tiles = page.getByTestId('home-tiles').locator('a:visible')
  await expect(tiles).toHaveCount(2)
  await expect(page.getByTestId(SELECTORS.dashboard.tile('quit-nicotine'))).toBeVisible()
  await expect(page.getByTestId(SELECTORS.dashboard.tile('time'))).toBeVisible()
  await expect(page.getByTestId(SELECTORS.dashboard.tile('dating'))).toBeHidden()
})

test('Prices cannot be opened in the app: the plain "Not available" screen shows instead', async () => {
  // Store rules: no selling inside the app (his Q2, src/native/appGate.ts). This
  // checked a Prices link on /life until 2026-12-19, when the app became the
  // launch site and /life stopped opening in it at all.
  await page.goto(url('/pricing'))
  await expect(page).toHaveURL(/\/web-only/)
  await expect(page.getByRole('heading', { name: /Not available in the app/ })).toBeVisible()
})

test('Tools for quitting opens at /quit', async () => {
  await page.goto(url('/quit'))
  await expect(page).toHaveTitle(/^Tools for quitting/)
  await expect(page.getByRole('heading', { name: 'What do you want to quit?' })).toBeVisible()
})

test('the Time Log opens', async () => {
  await page.goto(url(ROUTES.time))
  await expect(page.getByRole('heading', { name: 'Time Log', exact: true })).toBeVisible()
})

test('Back on Home leaves the app, and the app opens again after it', async () => {
  // Found on the emulator 2026-12-19: on Home the phone's Back button did nothing.
  await page.goto(url(ROUTES.dashboard))
  await expect(page.getByTestId(SELECTORS.dashboard.content)).toBeVisible()
  await device.shell('input keyevent KEYCODE_BACK')
  await expect
    .poll(async () => (await device.shell('dumpsys activity activities | grep topResumedActivity')).toString(), {
      message: 'the app is still in front after Back on Home',
      timeout: 15_000,
    })
    .not.toContain(PACKAGE)
  page = await openApp()
  await expect(page.getByTestId(SELECTORS.dashboard.content)).toBeVisible()
})

test('with the site gone, the app shows its own No connection screen', async () => {
  const pid = Number(process.env.APP_SERVER_PID)
  if (!Number.isInteger(pid) || pid <= 1) throw new Error('APP_SERVER_PID is unset: the job starts the site in its own process group.')
  // The whole group: `npm start` and the server it started.
  process.kill(-pid, 'SIGTERM')
  await expect
    .poll(() => fetch(url('/api/healthz')).then(() => 'still up', () => 'stopped'), { timeout: 30_000 })
    .toBe('stopped')

  // No internet either, so the screen's own retry (it asks the live site every
  // few seconds) cannot leave the screen mid-check, and never touches the live site.
  await device.shell('cmd connectivity airplane-mode enable')
  try {
    page = await openApp()
    await expect(page.getByRole('heading', { name: 'No connection' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  } finally {
    await device.shell('cmd connectivity airplane-mode disable')
  }
})
