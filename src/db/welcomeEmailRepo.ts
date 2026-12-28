/**
 * THE ONLY FILE THAT WRITES OR READS `welcome_emails` (supabase/migrations/20261228150000_welcome_emails.sql).
 * Server key only. No address is ever put in an error message.
 */
import { createAdminSupabaseClient } from "@/src/db/server"

export type WelcomeRecipient = { user_id: string; email: string }

/** Takes up to `limit` new accounts that wait for the email. Each one's next try is already written down. */
export async function claimWelcomeEmails(limit: number): Promise<WelcomeRecipient[]> {
  const { data, error } = await createAdminSupabaseClient().rpc("welcome_emails_claim", { p_limit: limit })
  if (error) throw new Error(`welcome email claim failed: ${error.code ?? "unknown"}`)
  return (data ?? []) as WelcomeRecipient[]
}

export async function markWelcomeEmailSent(userId: string, at: Date): Promise<void> {
  const { error } = await createAdminSupabaseClient().from("welcome_emails").update({ sent_at: at.toISOString() }).eq("user_id", userId)
  if (error) throw new Error(`welcome email mark failed: ${error.code ?? "unknown"}`)
}

export type WelcomeEmailState = "ok" | "late" | "unknown"

/** The alarm's route is public, so its answer is kept 10 minutes per server, a failed question too. */
const STATE_CACHE_MS = 10 * 60_000

async function askLate(): Promise<boolean> {
  const { data, error } = await createAdminSupabaseClient().rpc("welcome_emails_late")
  if (error) throw new Error(error.message)
  if (typeof data !== "boolean") throw new Error("welcome_emails_late gave no yes/no")
  return data
}

let cached: { at: number; state: Promise<WelcomeEmailState> } | null = null

/** "late" when somebody has waited more than two hours for the welcome email. */
export function welcomeEmailState(ask: () => Promise<boolean> = askLate, now: number = Date.now()): Promise<WelcomeEmailState> {
  if (cached && now - cached.at < STATE_CACHE_MS) return cached.state
  const state = ask().then(
    (late): WelcomeEmailState => (late ? "late" : "ok"),
    (): WelcomeEmailState => "unknown",
  )
  cached = { at: now, state }
  return state
}

/** Tests only: forget the kept answer. */
export function forgetWelcomeEmailState(): void {
  cached = null
}
