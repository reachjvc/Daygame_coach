import { createAdminSupabaseClient } from "@/src/db/supabase"
import { closeCallsOf } from "@/src/coaching/calls/callService"
import { getAllSubscriptionIds } from "@/src/db/settingsRepo"
import { cancelSubscriptionNow } from "@/src/settings/settingsService"

export { DELETE_CONFIRM_WORD } from "./confirmWord"

/**
 * DELETE AN ACCOUNT AND EVERYTHING IN IT (Plans/app.md, step 5b).
 *
 * Both app stores refuse an app that lets people make an account but not
 * delete it from inside the app (Apple 5.1.1(v); Google's account-deletion
 * policy). The person asks for it in You, and confirms by typing a word.
 *
 * WHAT GOES. Removing the person's login (`auth.users`) removes every row they
 * own: each table is linked to it with ON DELETE CASCADE, which
 * tests/integration/db/userDataCascades.integration.test.ts proves for every
 * table from the database's own catalog, so a new table is covered the day it
 * is made. Only crash reports stay, with the name cleared.
 *
 * ORDER. Every subscription on the person's purchases is ended first (one
 * Stripe already ended, or a test-mode one, is skipped). If that fails, the
 * account is not deleted: a deleted person must never go on being charged.
 * A retry is safe, since a subscription already ended is skipped.
 * A coaching call still ahead is called off first, so the coach is not left waiting; if that fails, the account is
 * deleted all the same.
 */
export async function deleteAccount(userId: string): Promise<void> {
  for (const subscriptionId of await getAllSubscriptionIds(userId)) {
    await cancelSubscriptionNow(subscriptionId)
  }
  await closeCallsOf(userId).catch((e: unknown) => console.error("Calls not called off:", e instanceof Error ? e.message : "unknown"))
  const { error } = await createAdminSupabaseClient().auth.admin.deleteUser(userId)
  if (error) throw new Error(`Could not delete the account: ${error.message}`)
}
