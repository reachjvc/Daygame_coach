/**
 * THE ONLY FILE THAT READS OR WRITES `quit_answers` ("Tools for quitting",
 * 2026-12-17; supabase/migrations/20261217100000_quit_answers.sql).
 *
 * Visitors without an account save here, so every call uses the service role
 * (RLS is on with no policies; nothing else can reach the table). That puts
 * the fence in this file: every read and write names exactly one owner, a
 * visitor id the server minted or an account id the server verified. Callers
 * never pass anything the browser chose as an owner.
 *
 * Nothing a person typed is ever put in an error message.
 */

import type { QuitAnswers } from "@/src/quit/answers"
import { createAdminSupabaseClient } from "./supabase"

/** Whose answers: a visitor's (random cookie id) or an account's. */
export type QuitOwner = { visitorId: string } | { userId: string }

/** A saved answer set and when the server saved it. */
export type SavedQuitAnswers = { answers: QuitAnswers; savedAt: string }

/** What `claimQuitAnswers` did: nothing to move, moved, or dropped because the account already had answers. */
export type ClaimResult = "none" | "moved" | "kept"

function ownerColumn(owner: QuitOwner): ["visitor_id" | "user_id", string] {
  return "userId" in owner ? ["user_id", owner.userId] : ["visitor_id", owner.visitorId]
}

/** The owner's saved answers, or null when they have none. */
export async function readQuitAnswers(owner: QuitOwner): Promise<SavedQuitAnswers | null> {
  const [column, id] = ownerColumn(owner)
  const { data, error } = await createAdminSupabaseClient()
    .from("quit_answers")
    .select("answers, updated_at")
    .eq(column, id)
    .maybeSingle()
  if (error) throw new Error(`quit answers read failed: ${error.code ?? "unknown"}`)
  if (!data) return null
  return { answers: data.answers as QuitAnswers, savedAt: new Date(data.updated_at).toISOString() }
}

/**
 * Replace the owner's answers with `answers`, but only if the saved copy is
 * still the one the browser last saw: `base` is its save time, null when the
 * browser saw none. Returns the new save time, or "conflict" when the server's
 * copy changed since (the browser then reads it again).
 */
export async function saveQuitAnswers(owner: QuitOwner, answers: QuitAnswers, base: string | null): Promise<string | "conflict"> {
  const [column, id] = ownerColumn(owner)
  const row = { [column]: id, answers, updated_at: new Date().toISOString() }
  const table = createAdminSupabaseClient().from("quit_answers")
  const { data, error } =
    base === null
      ? await table.upsert(row, { onConflict: column, ignoreDuplicates: true }).select("updated_at")
      : await table.update({ answers: row.answers, updated_at: row.updated_at }).eq(column, id).eq("updated_at", base).select("updated_at")
  if (error) throw new Error(`quit answers save failed: ${error.code ?? "unknown"}`)
  if (!data || data.length === 0) return "conflict"
  return new Date(data[0]!.updated_at).toISOString()
}

/**
 * Move the visitor's answers into the account (sign-up or log-in on this
 * browser). One database step: `claim_quit_answers`.
 */
export async function claimQuitAnswers(visitorId: string, userId: string): Promise<ClaimResult> {
  const { data, error } = await createAdminSupabaseClient().rpc("claim_quit_answers", {
    p_visitor: visitorId,
    p_user: userId,
  })
  if (error) throw new Error(`quit answers claim failed: ${error.code ?? "unknown"}`)
  return data as ClaimResult
}
