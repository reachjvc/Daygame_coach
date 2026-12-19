import { _android as android, expect, test, type AndroidDevice, type CDPSession, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fillSecret } from '../e2e/helpers/secret'
import { SELECTORS } from '../e2e/helpers/selectors'
import { stackAdmin } from '../e2e/fixtures/stack'
import { ROUTES } from '@/src/shared/routes'

/**
 * THE TIME LOG WITH NO INTERNET, IN THE REAL APP (Plans/app.md, step 5):
 * start and stop a timer offline, open the app cold offline, then get the
 * internet back and check the account holds each entry once, as long as it ran.
 *
 * A MANUAL PROOF, NOT PART OF THE CI JOB (skipped unless OFFLINE_PROOF=1): it needs
 *   - a PRODUCTION build of the site (the offline copy of the Time Log is kept by a
 *     service worker, public/sw.js, which only a production build registers), and
 *   - the debug app's "No connection" page pointed at the local site. That page
 *     (mobile/www/offline.html) opens the LIVE site's Time Log, which a test must
 *     not: after `npx cap sync android`, change `var SITE` in
 *     mobile/android/app/src/main/assets/public/offline.html (a build copy, not in
 *     git) to the local site, then `./gradlew assembleDebug`.
 * How it was run, and what it found: docs/tech/app.md, "Time Log with no internet".
 *
 * "No internet" is three things done together, because the emulator reaches the
 * machine's site through `adb reverse`, a cable that airplane mode does not cut:
 * airplane mode, the cable's two ports taken away (site and test backend), and the
 * open page's own network switched off (see goOffline).
 */
test.skip(process.env.OFFLINE_PROOF !== '1', 'manual proof: needs a production build and the patched offline page (see the top of this file)')

const PACKAGE = 'com.tenkdaysclub.app'
const SITE = process.env.APP_URL
const PICTURES = process.env.OFFLINE_PICTURES ?? path.resolve(__dirname, '../../app-emulator-results/pictures')
const ADB = process.env.ADB ?? 'adb'

test.describe.configure({ mode: 'serial' })

let device: AndroidDevice
let page: Page
let userId: string
let account: { email: string; password: string }
let ports: string[]

/** What each timer ran, by the phone's own clock (seconds), read from its row when it was stopped. */
const shownSeconds: Record<string, number> = {}

function url(route: string): string {
  if (!SITE) throw new Error('APP_URL is unset: it names the site the app was built to open.')
  return new URL(route, SITE).toString()
}

async function picture(name: string): Promise<void> {
  mkdirSync(PICTURES, { recursive: true })
  await device.screenshot({ path: path.join(PICTURES, `${name}.png`) })
}

/**
 * Closes the app and opens it from nothing. Closed the way a person does: it
 * leaves the screen first (Home), and only then does Android end it. A kill
 * while it is on screen skips onPause, where the app writes the login to disk
 * (MainActivity.onPause), and opened again it was signed out (2026-12-19).
 */
async function openApp(): Promise<Page> {
  await device.shell('input keyevent KEYCODE_HOME')
  await expect
    .poll(async () => (await device.shell('dumpsys activity activities | grep topResumedActivity')).toString(), { timeout: 15_000 })
    .not.toContain(PACKAGE)
  await device.shell(`am force-stop ${PACKAGE}`)
  await device.shell(`am start -n ${PACKAGE}/.MainActivity`)
  const webView = await device.webView({ pkg: PACKAGE }, { timeout: 60_000 })
  return webView.page()
}

/**
 * No signal: the phone's offline signal, the site and backend refusing every new
 * request, and the open page's own connections cut (a connection already open
 * through `adb reverse` survives its port being taken away, and the page keeps
 * one warm by polling, so without the third the page would still get through).
 */
async function goOffline(): Promise<void> {
  await device.shell('cmd connectivity airplane-mode enable')
  for (const port of ports) execFileSync(ADB, ['reverse', '--remove', `tcp:${port}`])
  await pageNetwork(true)
}
async function goOnline(): Promise<void> {
  for (const port of ports) execFileSync(ADB, ['reverse', `tcp:${port}`, `tcp:${port}`])
  await device.shell('cmd connectivity airplane-mode disable')
  await pageNetwork(false)
}
/** The open page's network on or off (one session: its setting lives and dies with it). A page opened since has none of this. */
let pageSession: CDPSession | undefined
async function pageNetwork(offline: boolean): Promise<void> {
  try {
    pageSession ??= await page.context().newCDPSession(page)
    await pageSession.send('Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  } catch {
    /* the page is gone (the app was reopened): nothing of it to switch */
  }
}

const runBar = () => page.getByTestId('run-bar')
const row = (name: string) => page.locator('ul.divide-y li', { hasText: name }).first()
const savedBadge = () => page.locator('header').getByRole('button', { name: /^Saved\./ }).or(page.locator('header').getByText(/^Saved\./))
// "Offline" when the WebView knows it has no network, "Not saved" when it still thinks it has one.
const waitingBadge = () => page.locator('header').getByRole('button', { name: /^(Offline|Not saved)/ })

async function startTimer(name: string): Promise<void> {
  await runBar().getByRole('button', { name: /working on/ }).click()
  const sheet = page.getByRole('dialog', { name: 'New time entry' })
  await sheet.getByPlaceholder('I’m working on…').fill(name)
  await sheet.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(sheet).toBeHidden()
  await expect(runBar().getByRole('button', { name: 'Stop timer' })).toBeVisible()
}

async function stopTimer(name: string): Promise<void> {
  await runBar().getByRole('button', { name: 'Stop timer' }).click()
  await expect(runBar().getByRole('button', { name: 'Start timer' })).toBeVisible()
  const text = (await row(name).innerText()).replace(/\s+/g, ' ')
  const [h, m, s] = (text.match(/(\d+):(\d\d):(\d\d)/) ?? []).slice(1).map(Number)
  expect(h, `no length in the row: "${text}"`).not.toBeUndefined()
  shownSeconds[name] = h * 3600 + m * 60 + s
}

/** The account's live rows with this name, read straight from the test database. */
async function accountRows(name: string) {
  const { data, error } = await stackAdmin()
    .from('timetrack_entries')
    .select('id, description, started_at, stopped_at')
    .eq('user_id', userId)
    .eq('description', name)
    .is('deleted_at', null)
  if (error) throw new Error(`could not read the account: ${error.message}`)
  return data ?? []
}

const seconds = (row: { started_at: string; stopped_at: string | null }) =>
  (new Date(row.stopped_at as string).getTime() - new Date(row.started_at).getTime()) / 1000

test.beforeAll(async () => {
  const devices = await android.devices()
  if (devices.length === 0) throw new Error('No emulator is connected (adb devices is empty).')
  device = devices[0]

  const stack = JSON.parse(process.env.E2E_STACK_ENV ?? '{}') as { API_URL?: string }
  const backendPort = new URL(stack.API_URL ?? '').port
  ports = [new URL(SITE ?? '').port, backendPort]

  const created = { email: `app-offline-${randomUUID()}@test.local`, password: randomUUID() }
  const { data, error } = await stackAdmin().auth.admin.createUser({ ...created, email_confirm: true })
  if (error || !data.user) throw new Error(`could not create the test account: ${error?.message}`)
  userId = data.user.id
  const yes = await stackAdmin().rpc('give_consent', { p_user: userId, p_wording: 'site-v1' })
  if (yes.error) throw new Error(`could not record the test account's yes: ${yes.error.message}`)
  account = created

  // A phone that has never seen the site: the app keeps the Time Log's copy in its
  // own storage, which a past run (another account) would otherwise leave behind.
  await device.shell(`pm clear ${PACKAGE}`)
  page = await openApp()
})

// eslint-disable-next-line no-empty-pattern -- Playwright needs the destructuring pattern, even empty
test.afterEach(async ({}, testInfo) => {
  await picture(`offline-${testInfo.status === 'passed' ? 'ok' : 'FAILED'}-${testInfo.title.replace(/\W+/g, '-').slice(0, 60)}`)
})

test.afterAll(async () => {
  // Whatever happened, give the phone its internet back.
  try {
    await goOnline()
  } catch {
    /* already online */
  }
  await device?.close()
})

test('signed in, the Time Log opens and the app keeps its own copy of it', async () => {
  await page.goto(url('/auth/login'))
  await page.getByTestId(SELECTORS.auth.emailInput).fill(account.email)
  await fillSecret(page.getByTestId(SELECTORS.auth.passwordInput), account.password)
  await page.getByTestId(SELECTORS.auth.submitButton).click()
  await expect(page).toHaveURL(new RegExp(`${ROUTES.dashboard}$`))

  await page.goto(url(ROUTES.time))
  await expect(page.getByRole('heading', { name: 'Time Log', exact: true })).toBeVisible()
  await expect(savedBadge()).toBeVisible({ timeout: 60_000 })
  // The worker has the Time Log page, with its scripts, in its store.
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = (await caches.keys()).filter((n) => n.startsWith('app-shell-'))
          for (const n of names) if (await (await caches.open(n)).match('/time')) return true
          return false
        }),
      { timeout: 60_000 },
    )
    .toBe(true)
})

test('with no internet, a timer started and stopped in the open page is kept', async () => {
  await goOffline()
  await startTimer('Offline open page')
  await page.waitForTimeout(12_000)
  await stopTimer('Offline open page')
  // The phone's header says nothing when all is saved; with work waiting it says so.
  const onLine = await page.evaluate(() => navigator.onLine)
  test.info().annotations.push({ type: 'navigator.onLine in airplane mode', description: String(onLine) })
  await expect(waitingBadge()).toBeVisible({ timeout: 30_000 })
  expect(shownSeconds['Offline open page']).toBeGreaterThanOrEqual(11)
  expect(shownSeconds['Offline open page']).toBeLessThan(30)
  expect(await accountRows('Offline open page'), 'nothing could reach the account yet').toHaveLength(0)
})

test('with no internet, the app opened from nothing reaches the Time Log, and its running timer is still there', async () => {
  // Started offline, then the app is closed and opened again, still offline.
  await startTimer('Offline cold start')
  // The phone's browser writes a page's saved data to disk a few seconds after the page
  // asks, so an app killed in the same instant can lose it (seen 2026-12-19). A person
  // takes longer than that to close the app; the test waits as they would.
  await page.waitForTimeout(7_000)
  page = await openApp()
  // The app's own page, because the site cannot answer.
  await expect(page.getByRole('heading', { name: 'No connection' })).toBeVisible()
  await picture('offline-no-connection-page')
  await page.getByRole('button', { name: 'Open Time Log' }).click()

  await expect(page.getByRole('heading', { name: 'Time Log', exact: true })).toBeVisible({ timeout: 30_000 })
  await expect(runBar().getByRole('button', { name: 'Stop timer' })).toBeVisible()
  await expect(runBar()).toContainText('Offline cold start')
  await expect(row('Offline open page')).toBeVisible()
  await page.waitForTimeout(8_000)
  await stopTimer('Offline cold start')
  expect(shownSeconds['Offline cold start']).toBeGreaterThanOrEqual(8)
})

test('with the internet back, each entry reaches the account once, as long as it ran', async () => {
  await goOnline()
  await expect(savedBadge()).toBeVisible({ timeout: 90_000 })

  for (const name of ['Offline open page', 'Offline cold start']) {
    await expect.poll(async () => (await accountRows(name)).length, { timeout: 30_000, message: `${name} reaches the account` }).toBe(1)
    const [saved] = await accountRows(name)
    expect(saved.stopped_at, `${name} is stopped on the account`).not.toBeNull()
    // The screen's length and the account's agree to the second (the row's seconds are cut, not rounded).
    expect(Math.abs(seconds(saved) - shownSeconds[name]), `${name}: account length ${seconds(saved)}s, screen ${shownSeconds[name]}s`).toBeLessThanOrEqual(1.5)
  }
  // Nothing else on the account: no copy of either, no timer left running.
  const { data } = await stackAdmin().from('timetrack_entries').select('id, stopped_at').eq('user_id', userId).is('deleted_at', null)
  expect(data).toHaveLength(2)
  expect(data?.filter((e) => e.stopped_at === null)).toHaveLength(0)
})
