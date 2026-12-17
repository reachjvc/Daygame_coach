/**
 * THE ONLY FILE THAT READS OR WRITES `consents` (Plans/save-with-consent.md;
 * supabase/migrations/20261218100000_save_with_consent.sql).
 *
 * A yes is kept with the exact words it was given to (`consent_wordings`), and
 * stays as a record when it is taken back (`withdrawn_at`). Both tables have
 * RLS on with no policies, so every call here uses the service role; callers
 * pass only an account id the server verified.
 */

import type { ConsentPurpose } from "@/src/shared/consentWordings"
import { CONSENT_WORDINGS } from "@/src/shared/consentWordings"
import { createAdminSupabaseClient } from "./supabase"

/** Record a yes to the wording `wordingId` for every purpose it covers. A purpose with a standing yes keeps it. */
export async function giveConsent(userId: string, wordingId: string): Promise<void> {
  if (!CONSENT_WORDINGS[wordingId]) throw new Error("unknown consent wording")
  const { error } = await createAdminSupabaseClient().rpc("give_consent", { p_user: userId, p_wording: wordingId })
  if (error) throw new Error(`consent save failed: ${error.code ?? "unknown"}`)
}

/** The purposes the account has a standing yes for. */
export async function standingConsents(userId: string): Promise<Set<ConsentPurpose>> {
  const { data, error } = await createAdminSupabaseClient()
    .from("consents")
    .select("purpose")
    .eq("user_id", userId)
    .is("withdrawn_at", null)
  if (error) throw new Error(`consent read failed: ${error.code ?? "unknown"}`)
  return new Set((data ?? []).map((r) => r.purpose as ConsentPurpose))
}

/** True when the account has a standing yes for `purpose`. */
export async function hasConsent(userId: string, purpose: ConsentPurpose): Promise<boolean> {
  return (await standingConsents(userId)).has(purpose)
}
