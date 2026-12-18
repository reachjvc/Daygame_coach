import { createAdminSupabaseClient } from "@/src/db/server"

/**
 * IS THE DATABASE RUNNING OUT OF ROOM? Asked by `/api/healthz/storage` only.
 *
 * One yes/no from `storage_needs_attention()`: the database is past 400 MB, or
 * a person is past 80% of their storage allowance
 * (20261219100000_storage_allowance_and_earned_numbers.sql). The function is
 * for the server key only, so this reads it with the service role.
 *
 * The route is public, so the answer is kept 10 minutes per server: however
 * often it is asked, the database is asked at most that often. A failed
 * question is kept too, as "unknown".
 */

export type StorageState = "ok" | "attention" | "unknown"

export const STORAGE_CACHE_MS = 10 * 60_000

type Ask = () => Promise<boolean>

async function askDatabase(): Promise<boolean> {
  const { data, error } = await createAdminSupabaseClient().rpc("storage_needs_attention")
  if (error) throw new Error(error.message)
  if (typeof data !== "boolean") throw new Error("storage_needs_attention gave no yes/no")
  return data
}

let cached: { at: number; state: Promise<StorageState> } | null = null

export function storageState(ask: Ask = askDatabase, now: number = Date.now()): Promise<StorageState> {
  if (cached && now - cached.at < STORAGE_CACHE_MS) return cached.state
  const state = ask().then(
    (needsAttention): StorageState => (needsAttention ? "attention" : "ok"),
    (): StorageState => "unknown",
  )
  cached = { at: now, state }
  return state
}

/** Tests only: forget the kept answer. */
export function forgetStorageState(): void {
  cached = null
}
