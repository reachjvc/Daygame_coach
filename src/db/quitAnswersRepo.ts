/**
 * THE ONLY FILE THAT READS OR WRITES `quit_answers` ("Tools for quitting";
 * supabase/migrations/20261217100000_quit_answers.sql, and
 * 20261218100000_save_with_consent.sql, which made saving need the account's yes).
 *
 * Every call uses the service role (RLS is on with no policies), so the fence
 * is here: every call names one account id the server verified. Saving and
 * erasing happen in the database functions `save_quit_answers` and
 * `forget_quit_answers`, which check the account's "quit" yes and wait in line
 * per account, so a save can never bring back answers that were just erased.
 *
 * Nothing a person typed is ever put in an error message.
 */

import type { QuitAnswers } from "@/src/quit/answers"
import { createAdminSupabaseClient } from "./supabase"

/** A saved answer set and when the server saved it. */
export type SavedQuitAnswers = { answers: QuitAnswers; savedAt: string }

/** The account's saved answers, or null when it has none. */
export async function readQuitAnswers(userId: string): Promise<SavedQuitAnswers | null> {
  const { data, error } = await createAdminSupabaseClient()
    .from("quit_answers")
    .select("answers, updated_at")
    .eq("user_id", userId)
    .maybeSingle()
  if (error) throw new Error(`quit answers read failed: ${error.code ?? "unknown"}`)
  if (!data) return null
  return { answers: data.answers as QuitAnswers, savedAt: new Date(data.updated_at).toISOString() }
}

/**
 * Replace the account's answers with `answers`, but only while its "quit" yes
 * stands ("no-consent" otherwise) and only if the saved copy is still the one
 * the browser last saw: `base` is its save time, null when the browser saw
 * none ("conflict" otherwise; the browser then reads it again).
 * Returns the new save time.
 */
export async function saveQuitAnswers(
  userId: string,
  answers: QuitAnswers,
  base: string | null,
): Promise<string | "conflict" | "no-consent"> {
  const { data, error } = await createAdminSupabaseClient().rpc("save_quit_answers", {
    p_user: userId,
    p_answers: answers,
    p_base: base,
  })
  if (error) throw new Error(`quit answers save failed: ${error.code ?? "unknown"}`)
  if (data === "conflict" || data === "no-consent") return data
  return new Date(data as string).toISOString()
}

/** Erase the account's saved answers for real and take back its "quit" yes. */
export async function forgetQuitAnswers(userId: string): Promise<void> {
  const { error } = await createAdminSupabaseClient().rpc("forget_quit_answers", { p_user: userId })
  if (error) throw new Error(`quit answers delete failed: ${error.code ?? "unknown"}`)
}
