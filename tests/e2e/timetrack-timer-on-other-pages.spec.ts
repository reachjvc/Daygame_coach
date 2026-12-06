/**
 * THE RUNNING TIMER FOLLOWS YOU TO EVERY OTHER PAGE.
 *
 * The owner (2026-12-06): "i also want to see the time running on the browser
 * page, if i am on another page". Start a timer in the Time Log, go to Home:
 * the chip with the name and the clock is there, the tab says it too, and it
 * leads back to the Time Log. Stop it, and it is gone from Home. Runs at phone
 * and PC size (@phone).
 */

import { test, expect } from './fixtures/test'
import { ROUTES } from '@/src/shared/routes'
import { TRACKER, openFreshTracker, savedToAccount, startNamed, tapStop } from './helpers/timetrack'

test.describe('the running timer on the other pages @phone', () => {
  test('Home shows the running timer, the tab says it, and it leads to the Time Log', async ({ page }) => {
    await openFreshTracker(page)
    await startNamed(page, 'Reading')
    await savedToAccount(page)

    await page.goto(ROUTES.dashboard, { waitUntil: 'domcontentloaded' })
    const chip = page.getByTestId('running-timer-pill')
    await expect(chip).toBeVisible({ timeout: 20_000 })
    await expect(chip).toContainText('Reading')
    await expect(chip).toContainText(/\d:\d\d:\d\d/)
    await expect.poll(() => page.title()).toMatch(/^\d:\d\d:\d\d · Reading$/)

    // no sideways scroll from the chip
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    await page.screenshot({ path: test.info().outputPath(`home-with-timer-${test.info().project.name}.png`) })

    await chip.click()
    await expect(page).toHaveURL(new RegExp(`${TRACKER}$`))
    await expect(page.getByTestId('running-timer-pill')).toHaveCount(0)
  })

  test('after the timer is stopped, Home no longer shows it', async ({ page }) => {
    await openFreshTracker(page)
    await startNamed(page, 'Walk')
    await savedToAccount(page)
    await tapStop(page)
    await savedToAccount(page)

    // the chip's chance to appear is the account's answer: wait for it, then it must still be absent
    const answered = page.waitForResponse((r) => r.url().includes('/api/timetrack/running'))
    await page.goto(ROUTES.dashboard, { waitUntil: 'domcontentloaded' })
    expect((await answered).status()).toBe(200)
    await expect(page.getByTestId('running-timer-pill')).toHaveCount(0)
  })
})
