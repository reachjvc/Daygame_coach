/**
 * WHAT "TOOLS FOR QUITTING" ASKS OF, AND NOTES ON, THE LOGIN ITSELF: is a sign-up's email confirmed yet, and when was
 * the account last sent its book. Service role; callers pass an id they got from the auth service or a sign-up's ticket.
 *
 * The book's time sits in the login's `app_metadata` (only the server can write it), so it goes when the account goes.
 */
import { createAdminSupabaseClient } from "./supabase"

/** The key in `app_metadata`: when the book was last emailed. */
const BOOK_SENT = "quit_book_emailed_at"

/** The time in an account's `app_metadata` its book was last emailed, or null. */
export function bookSentAt(user: { app_metadata?: Record<string, unknown> }): Date | null {
  const at = user.app_metadata?.[BOOK_SENT]
  const time = typeof at === "string" ? new Date(at) : null
  return time && !Number.isNaN(time.getTime()) ? time : null
}

export async function noteBookSent(userId: string, at: Date): Promise<void> {
  const { error } = await createAdminSupabaseClient().auth.admin.updateUserById(userId, { app_metadata: { [BOOK_SENT]: at.toISOString() } })
  if (error) throw new Error(`book time not kept: ${error.code ?? error.status ?? "unknown"}`)
}

/** The email of the account `id` once it is confirmed; null while it is not, when it is older than `maxAgeMs`, or when there is none. */
export async function confirmedEmailOf(id: string, maxAgeMs: number): Promise<string | null> {
  const { data, error } = await createAdminSupabaseClient().auth.admin.getUserById(id)
  if (error) {
    if (error.status === 404) return null
    throw new Error(`sign-up check failed: ${error.code ?? error.status ?? "unknown"}`)
  }
  const { email, email_confirmed_at: confirmed, created_at: made } = data.user
  return email && confirmed && Date.now() - Date.parse(made) <= maxAgeMs ? email : null
}
