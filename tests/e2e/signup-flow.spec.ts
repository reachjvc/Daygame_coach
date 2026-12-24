import type { Page } from '@playwright/test'
import { urlOf } from "@/tests/support/appRoutes"
import { ROUTES } from "@/src/shared/routes"
import { test, expect, SIGNED_OUT } from './fixtures/test'
import { emailedAuthLink, emailedLoginLink, freshAddress, openEmailedLink, strongPassword } from './helpers/authEmail'
import { waitForHydration } from './helpers/hydration'
import { fillSecret } from './helpers/secret'
import { SELECTORS } from './helpers/selectors'

const ACTION_TIMEOUT = 2000
const AUTH_TIMEOUT = 15000

/**
 * Signing up, end to end, on the test backend: the form, the email the auth
 * service sends (caught by Mailpit), and the link in it. Until Phase 8 these
 * stubbed the auth service's answers, because a real signup would have made
 * an account in the live project and mailed a real address; the two that did
 * are real now, so they also prove the answers the stubs assumed.
 */

/** Fills the signup form and submits it. The password goes through `fillSecret`. */
async function signUp(page: Page, fields: { email: string; password: string }): Promise<void> {
  await page.goto('/auth/sign-up', { timeout: AUTH_TIMEOUT })
  await waitForHydration(page)
  await expect(page.getByTestId(SELECTORS.signup.form)).toBeVisible({ timeout: AUTH_TIMEOUT })
  await page.getByTestId(SELECTORS.signup.emailInput).fill(fields.email, { timeout: ACTION_TIMEOUT })
  await fillSecret(page.getByTestId(SELECTORS.signup.passwordInput), fields.password, { timeout: ACTION_TIMEOUT })
  await page.getByTestId(SELECTORS.signup.consentTick).check({ timeout: ACTION_TIMEOUT })
  // On the dev server a late re-render can empty a box after it was filled
  // (seen 22 Dec, on the name box sign-up had then); the browser then refuses
  // to send the form. Put the email back if so.
  const email = page.getByTestId(SELECTORS.signup.emailInput)
  if ((await email.inputValue()) !== fields.email) await email.fill(fields.email, { timeout: ACTION_TIMEOUT })
  await expect(email).toHaveValue(fields.email, { timeout: ACTION_TIMEOUT })
  await page.getByTestId(SELECTORS.signup.submitButton).click({ timeout: ACTION_TIMEOUT })
}

test.describe('Signup Flow', { tag: '@phone' }, () => {
  // A stranger signing up: no session of the worker's.
  test.use({ storageState: SIGNED_OUT })

  test('the sign-up button stays off until the box is ticked', async ({ page }) => {
    // Plans/save-with-consent.md: the site keeps health, habit and dating
    // answers only with an explicit yes, and a box ticked for you is none.
    await page.goto('/auth/sign-up', { timeout: AUTH_TIMEOUT })
    await waitForHydration(page)
    const box = page.getByTestId(SELECTORS.signup.consentTick)
    await expect(box).not.toBeChecked()
    await expect(page.getByTestId(SELECTORS.signup.submitButton)).toBeDisabled()
    await box.check()
    await expect(page.getByTestId(SELECTORS.signup.submitButton)).toBeEnabled()
  })

  test('log in is one tap away at the top of the form', async ({ page }) => {
    // The phone app opens sign-up for anyone signed out, returning members too
    // (src/native/appGate.ts), so the way to log in must be plain to see.
    await page.goto('/auth/sign-up', { timeout: AUTH_TIMEOUT })
    await waitForHydration(page)
    await page.getByTestId('auth-switch-log-in').click({ timeout: ACTION_TIMEOUT })
    await page.waitForURL(/\/auth\/login/, { timeout: AUTH_TIMEOUT })
    await expect(page.getByTestId('auth-switch-log-in')).toHaveAttribute('aria-current', 'page')
  })

  test('the emailed confirmation link goes through /auth/confirm and signs the new account in', async ({ page }) => {
    // The regression this guards broke every real signup: the emailed link
    // carries a one-time code that must be exchanged for a session. Pointing
    // it at /dashboard meant the code was never redeemed and the confirmed
    // user was bounced back to the login page. So: sign up, open the link the
    // email holds, and be signed in as the account just made.
    const email = freshAddress('signup')
    await signUp(page, { email, password: strongPassword() })
    await page.waitForURL(/\/auth\/sign-up-success/, { timeout: AUTH_TIMEOUT })

    const link = await emailedAuthLink(email, 'signup')
    expect(link.redirectTo, 'where the confirmation link sends the browser').toContain('/auth/confirm')
    expect(link.redirectTo).not.toMatch(urlOf(ROUTES.dashboard, "(\\?|$)"))

    expect(await openEmailedLink(page, link), 'where the link left the browser').not.toMatch(/^\/auth\//)

    // Signed in, and as the new account rather than anyone else. The box it
    // ticked was recorded: no one-time ask stands in front of the page.
    await page.goto(ROUTES.settings, { timeout: AUTH_TIMEOUT })
    await expect(page.getByTestId(SELECTORS.settings.userEmail)).toHaveText(email, { timeout: AUTH_TIMEOUT })
    await expect(page.getByTestId('consent-ask')).toHaveCount(0)
  })

  test('an email that already has an account sees "check your email", and its inbox gets a log-in link', async ({ page, throwawayAccount }) => {
    // His pick (2026-12-24): the screen never says "this email has an account",
    // or anyone could test a stranger's address. The owner learns it by email
    // (src/shared/existingAccount.ts). A real, confirmed account, a real answer
    // from the auth service and the real email.
    await signUp(page, { email: throwawayAccount.email, password: strongPassword() })
    await page.waitForURL(/\/auth\/sign-up-success/, { timeout: AUTH_TIMEOUT })
    await expect(page.getByTestId(SELECTORS.signup.errorMessage)).toHaveCount(0)

    const link = await emailedLoginLink(throwawayAccount.email)
    await openEmailedLink(page, link)
    await page.goto(ROUTES.settings, { timeout: AUTH_TIMEOUT })
    await expect(page.getByTestId(SELECTORS.settings.userEmail)).toHaveText(throwawayAccount.email, { timeout: AUTH_TIMEOUT })
  })

  test('a known email answered with a stand-in user (no error) still sends the log-in email', async ({ page }) => {
    // Some auth versions answer a known address with a user that has no
    // identities instead of an error; the live site did on 2026-12-22. That
    // answer is played here, and the page must ask for the log-in email.
    const email = freshAddress('known')
    await page.route('**/auth/v1/signup**', (r) =>
      r.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: '00000000-0000-4000-8000-000000000000',
          aud: 'authenticated',
          role: '',
          email,
          identities: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          user_metadata: {},
          app_metadata: { provider: 'email', providers: ['email'] },
        }),
      }),
    )
    const asked = page.waitForRequest((r) => r.url().includes('/auth/v1/otp') && r.method() === 'POST', { timeout: AUTH_TIMEOUT })
    await signUp(page, { email, password: strongPassword() })
    expect((await asked).postDataJSON()).toMatchObject({ email, create_user: false })
    await page.waitForURL(/\/auth\/sign-up-success/, { timeout: AUTH_TIMEOUT })
  })
})
