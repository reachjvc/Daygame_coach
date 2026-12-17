/**
 * THE ONE-TIME ASK FOR ACCOUNTS MADE BEFORE THE SIGN-UP BOX EXISTED
 * (src/profile/components/ConsentGate.tsx, Plans/save-with-consent.md).
 * Such an account sees the box instead of its pages until it ticks it; then
 * the page shows, and the ask does not come back.
 */
import { test, expect, SIGNED_OUT, signIn } from './fixtures/test'
import { ROUTES } from '@/src/shared/routes'
import { SELECTORS } from './helpers/selectors'

test.use({ storageState: SIGNED_OUT })

test('@phone an account without the yes is asked once; after ticking, its page shows', async ({ page, accountWithoutYes }) => {
  test.slow() // a log-in and two loads of the settings page
  await signIn(page, accountWithoutYes)
  await page.goto(ROUTES.settings)
  const ask = page.getByTestId('consent-ask')
  await expect(ask).toBeVisible()
  const go = page.getByTestId('consent-ask-continue')
  await expect(go).toBeDisabled()

  await page.getByTestId('consent-tick-input').check()
  await go.click()
  await expect(ask).toHaveCount(0, { timeout: 15000 })

  await page.reload()
  await expect(page.getByTestId('consent-ask')).toHaveCount(0)
})

test('@phone an account that said yes at sign-up is never asked', async ({ page, throwawayAccount }) => {
  await signIn(page, throwawayAccount)
  await page.goto(ROUTES.settings)
  await expect(page.getByTestId(SELECTORS.settings.userEmail)).toHaveText(throwawayAccount.email)
  await expect(page.getByTestId('consent-ask')).toHaveCount(0)
})
