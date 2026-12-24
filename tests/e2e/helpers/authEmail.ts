/**
 * THE EMAIL HALF OF SIGNING UP AND RESETTING A PASSWORD, ON THE TEST BACKEND.
 *
 * The local auth service mails every link to Mailpit (fixtures/mailpit.ts), so
 * a spec can sign up, wait for the email a person would get and open the link
 * in it — the whole flow, with nothing stubbed. Every address here is new, so
 * the inbox search finds this test's mail and nobody else's.
 */
import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { linkIn, waitForEmail } from '../fixtures/mailpit'
import { stackAdmin } from '../fixtures/stack'
import type { Credentials } from '../fixtures/test'

/** An address no other test, worker or run uses. Safe to print. */
export function freshAddress(label: string): string {
  return `e2e-${label}-${randomUUID()}@test.local`
}

/**
 * A password the app's own rules accept (src/shared/passwordRules.ts: eight
 * characters, a lowercase letter, a capital, a number). Type it with
 * `fillSecret`, never `fill`, and never print it.
 */
export function strongPassword(): string {
  return `Aa1-${randomUUID()}`
}

/**
 * An account that signed up and never clicked its link: it exists, and the
 * auth service refuses to sign it in ("Email not confirmed"). Made through the
 * admin API, which sends no email, so its first email is the one the test asks
 * for. It carries the sign-up box's yes in its metadata, as the sign-up page
 * sends it (app/auth/sign-up/page.tsx), so the account is not stopped by the
 * one-time consent ask once its link has signed it in.
 */
export async function createUnconfirmedAccount(label: string): Promise<Credentials> {
  const email = freshAddress(label)
  const password = strongPassword()
  const { data, error } = await stackAdmin().auth.admin.createUser({
    email,
    password,
    email_confirm: false,
    user_metadata: { consent: 'site-v1' },
  })
  if (error || !data.user) throw new Error(`could not create the unconfirmed account ${email}: ${error?.message}`)
  return { id: data.user.id, email, password }
}

export interface EmailedLink {
  /**
   * The link as it is in the email. Sign-up: our /auth/confirm with a token
   * (supabase/templates/confirm-signup.html), so it works in any browser.
   * Recovery: the same (supabase/templates/recovery.html) once the test backend
   * runs with that template; before that, the auth service's own verify address.
   */
  href: string
  /** Where the auth service will send the browser once the link is opened. */
  redirectTo: string
}

/**
 * The newest auth link mailed to `to` of this kind, waiting for it to arrive.
 * `signup` is a confirmation (first send or a resend), `recovery` a password
 * reset.
 */
export async function emailedAuthLink(to: string, type: 'signup' | 'recovery'): Promise<EmailedLink> {
  const email = await waitForEmail(to)
  const found = linkIn(email, type === 'signup' ? /\/auth\/confirm\?token_hash=[^&]+&type=email/ : /\/auth\/confirm\?token_hash=[^&]+&type=recovery|\/auth\/v1\/verify\?.*type=recovery/)
  const href = onTheAppUnderTest(found)
  return { href, redirectTo: new URL(href).searchParams.get('redirect_to') ?? '' }
}

/**
 * The "You already have an account" email (supabase/templates/existing-account.html)
 * mailed to `to`, and its log-in link.
 */
export async function emailedLoginLink(to: string): Promise<EmailedLink> {
  const email = await waitForEmail(to, { subject: /already have an account/i, timeout: 30000 })
  const href = onTheAppUnderTest(linkIn(email, /\/auth\/confirm\?token_hash=[^&]+&type=email/))
  return { href, redirectTo: new URL(href).searchParams.get('redirect_to') ?? '' }
}

/**
 * The email names the site by the auth service's fixed Site URL (localhost:3200),
 * not by wherever this run's app is. A run pointed at another address
 * (`PW_BASE_URL`) would open the link on whatever else answers on :3200 -- an
 * older checkout's server -- and pass or fail by what that server knows. So the
 * link is opened on the app under test. Same address (the default): no change.
 */
function onTheAppUnderTest(href: string): string {
  const app = process.env.PW_BASE_URL
  if (!app) return href
  const url = new URL(href)
  if (url.pathname.startsWith('/auth/confirm')) url.href = `${new URL(app).origin}${url.pathname}${url.search}`
  return url.href
}

/**
 * Opens an emailed link the way a person does, and says where the browser
 * ended up — path and query, so a failure reads `/auth/login?error=…`.
 *
 * A token link opens on the "Continue" page and checks nothing until the
 * button is tapped (so a mail scanner that opens links first cannot use it up).
 * This taps it, as the person does. The old code links and the refused kinds
 * go straight on with a redirect, so there is nothing to tap.
 */
export async function openEmailedLink(page: Page, link: EmailedLink): Promise<string> {
  await openEmailedLinkOnly(page, link)
  if (new URL(page.url()).pathname === CONTINUE_PATH) await tapContinue(page)
  const landed = new URL(page.url())
  return `${landed.pathname}${landed.search}`
}

const CONTINUE_PATH = '/auth/confirm/continue'

/** A visit to the link and nothing more: what a mail scanner does. */
export async function openEmailedLinkOnly(page: Page, link: EmailedLink): Promise<void> {
  await page.goto(link.href, { timeout: 15000 })
}

/** The one big button on the Continue page. Every hop after it is a server redirect, so the address is settled once the navigation is. */
export async function tapContinue(page: Page): Promise<void> {
  await Promise.all([
    page.waitForURL((url) => !url.pathname.startsWith('/auth/confirm'), { timeout: 15000 }),
    page.getByTestId('confirm-continue').click({ timeout: 15000 }),
  ])
}

/**
 * A password-reset link exactly as supabase/templates/recovery.html builds it:
 * our /auth/confirm with a token, and the address the forgot-password page asks
 * for. Made by the auth service's admin API (no email is sent), so it does not
 * depend on which template the running test backend was started with. Each call
 * makes a new token, and only the newest one for an account works.
 */
export async function resetLinkFor(email: string, origin: string): Promise<EmailedLink> {
  const { data, error } = await stackAdmin().auth.admin.generateLink({ type: 'recovery', email })
  if (error || !data.properties?.hashed_token) throw new Error(`could not make a reset link for ${email}: ${error?.message}`)
  const redirectTo = `${origin}/auth/confirm?next=/auth/reset-password`
  const href = `${origin}/auth/confirm?token_hash=${data.properties.hashed_token}&type=recovery&redirect_to=${redirectTo}`
  return { href, redirectTo }
}
