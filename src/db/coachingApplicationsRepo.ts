/**
 * THE ONLY FILE THAT WRITES OR READS `coaching_applications`
 * (supabase/migrations/20261224120000_coaching_applications.sql).
 *
 * The table has no policy and no client rights, so every call here uses the service role: the fence is the route
 * above it (this site only, a signed-in account with a confirmed email, a rate limit, the ticked boxes). Nothing a person typed is ever put in an error message.
 */
import { COACH_WORDING, COACH_WORDING_ID, type CoachApplication } from "@/src/quit/coachApply"
import { readAllRows } from "./paging"
import { createAdminSupabaseClient } from "./supabase"

/** Postgres: a second open application for one account. */
const DUPLICATE = "23505"
/** The table's own ceiling (`coaching_applications_ceiling`). */
const TABLE_FULL = "54000"

/** Who applies: the signed-in account's id and its confirmed email, as the server read them (never from the body). */
export type Applicant = { userId: string; email: string }

/** "saved"; "duplicate" when that account already has an open one (the person is told "sent" either way); "full" at the ceiling. */
export async function addCoachingApplication(who: Applicant, app: CoachApplication): Promise<"saved" | "duplicate" | "full"> {
  const { error } = await createAdminSupabaseClient().from("coaching_applications").insert({
    user_id: who.userId,
    name: app.name,
    email: who.email,
    quitting: app.quitting,
    why: app.why,
    is_adult: true,
    consent_wording_id: COACH_WORDING_ID,
    consent_wording: COACH_WORDING,
  })
  if (!error) return "saved"
  if (error.code === DUPLICATE) return "duplicate"
  if (error.code === TABLE_FULL) return "full"
  throw new Error(`coaching application save failed: ${error.code ?? "unknown"}`)
}

export type StoredCoachingApplication = {
  id: string
  user_id: string
  name: string
  email: string
  quitting: string
  why: string
  status: string
  created_at: string
  consent_wording_id: string
  consent_given_at: string
}

/** Newest first, for the admin route. */
export async function listCoachingApplications(limit = 100): Promise<StoredCoachingApplication[]> {
  const { data, error } = await createAdminSupabaseClient()
    .from("coaching_applications")
    .select("id, user_id, name, email, quitting, why, status, created_at, consent_wording_id, consent_given_at")
    .order("created_at", { ascending: false })
    .limit(limit)
  if (error) throw new Error(`coaching applications read failed: ${error.code ?? "unknown"}`)
  return data as StoredCoachingApplication[]
}

export type CoachingStatus = "new" | "called" | "accepted" | "declined"

/** The owner's answer to an application. "accepted" is what lets that account pay (/coaching). */
export async function setCoachingStatus(id: string, status: Exclude<CoachingStatus, "new">): Promise<void> {
  const { error } = await createAdminSupabaseClient().from("coaching_applications").update({ status }).eq("id", id)
  if (error) throw new Error(`coaching application update failed: ${error.code ?? "unknown"}`)
}

/** The newest application of this account that the owner accepted, or null: only that one may be paid for. */
export async function acceptedApplication(userId: string): Promise<Pick<StoredCoachingApplication, "id" | "name" | "email" | "quitting"> | null> {
  const { data, error } = await createAdminSupabaseClient()
    .from("coaching_applications")
    .select("id, name, email, quitting")
    .eq("user_id", userId)
    .eq("status", "accepted")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`coaching application read failed: ${error.code ?? "unknown"}`)
  return data
}

/** What booking a call needs to know about an application (src/coaching/calls/callService.ts). */
export type CallApplication = Pick<StoredCoachingApplication, "id" | "user_id" | "name" | "email" | "status" | "created_at"> & {
  extra_calls: number
  calls_until: string | null
  nudged_at: string | null
}
const CALL_COLUMNS = "id, user_id, name, email, status, created_at, extra_calls, calls_until, nudged_at"

/** This account's applications, newest first. */
export async function applicationsOf(userId: string): Promise<CallApplication[]> {
  const { data, error } = await createAdminSupabaseClient()
    .from("coaching_applications")
    .select(CALL_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(50)
  if (error) throw new Error(`coaching applications read failed: ${error.code ?? "unknown"}`)
  return data as CallApplication[]
}

export async function applicationsByIds(ids: readonly string[]): Promise<CallApplication[]> {
  if (ids.length === 0) return []
  const { data, error } = await createAdminSupabaseClient().from("coaching_applications").select(CALL_COLUMNS).in("id", [...new Set(ids)])
  if (error) throw new Error(`coaching applications read failed: ${error.code ?? "unknown"}`)
  return data as CallApplication[]
}

/** Everyone the owner accepted, for the hourly look at who has calls left. */
export async function acceptedApplications(): Promise<CallApplication[]> {
  const db = createAdminSupabaseClient()
  return readAllRows<CallApplication>("coaching_applications", (from, to) =>
    db.from("coaching_applications").select(CALL_COLUMNS).eq("status", "accepted").order("created_at", { ascending: false }).order("id").range(from, to),
  )
}

export async function markNudged(id: string, at: Date): Promise<void> {
  const { error } = await createAdminSupabaseClient().from("coaching_applications").update({ nudged_at: at.toISOString() }).eq("id", id)
  if (error) throw new Error(`coaching nudge save failed: ${error.code ?? "unknown"}`)
}

/** One more call from the owner. His whole bank then stays open for at least 30 days. */
export const giveCall = (id: string): Promise<void> => extendCalls(id, 1)
/** A call that came back to him: no extra one, but at least 30 days to use it. */
export const keepOpen = (id: string): Promise<void> => extendCalls(id, 0)

async function extendCalls(id: string, extra: 0 | 1): Promise<void> {
  const { error } = await createAdminSupabaseClient().rpc("coaching_give_call", { p_application: id, p_calls: extra })
  if (error) throw new Error(`coaching give call failed: ${error.code ?? "unknown"}`)
}
