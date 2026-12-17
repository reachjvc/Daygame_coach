/**
 * THE WORDS A PERSON SAYS YES TO (Plans/save-with-consent.md).
 *
 * Answers about an addiction are health information (GDPR Article 9); we keep
 * them only after an explicit yes: a box the person ticks, next to these words.
 * The database holds the same words in `consent_wordings`
 * (supabase/migrations/20261218100000_save_with_consent.sql), and every yes
 * points at the id it was given to. `tests/unit/shared/consentWordings.test.ts`
 * keeps this file and the migration in step.
 *
 * Never change a wording in place: add a new id (`quit-v2`), with a migration
 * that inserts it, and show the new one. Old yeses keep their old words.
 *
 * Wording: Claude's (2026-12-17), shown to him on the review page.
 */

/** What a yes allows. "quit": Tools for quitting answers. "tools": what a person enters in the site's other tools. */
export type ConsentPurpose = "quit" | "tools"

export type ConsentWording = { id: string; purposes: readonly ConsentPurpose[]; text: string }

/** The box on the quit page's save sheet. */
export const QUIT_WORDING: ConsentWording = {
  id: "quit-v1",
  purposes: ["quit"],
  text: "Save my answers in Tools for quitting to my account. They are health information. They stay private to me, and I can delete them any time.",
}

/** The box on the site's sign-up page, and the one-time ask for accounts made before it. */
export const SITE_WORDING: ConsentWording = {
  id: "site-v1",
  purposes: ["tools", "quit"],
  text: "Keep what I enter in the tools in my account. This can include health, habit and dating information. It stays private to me, and I can delete it any time.",
}

/** Every wording that may be given today, by id. */
export const CONSENT_WORDINGS: Readonly<Record<string, ConsentWording>> = {
  [QUIT_WORDING.id]: QUIT_WORDING,
  [SITE_WORDING.id]: SITE_WORDING,
}

/** The line under every sign-up button (Plans/save-with-consent.md, "Accounts 18+"). */
export const AGE_LINE = "You must be 18 or older to make an account."
