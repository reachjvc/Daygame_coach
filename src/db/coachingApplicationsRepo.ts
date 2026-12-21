/**
 * THE ONLY FILE THAT WRITES OR READS `coaching_applications`
 * (supabase/migrations/20261221120000_coaching_applications.sql).
 *
 * The table has no policy and no client rights, so every call here uses the service role: the fence is the route
 * above it (this site only, a rate limit, a ticked box). Nothing a person typed is ever put in an error message.
 */
import { COACH_WORDING, COACH_WORDING_ID, type CoachApplication } from "@/src/quit/coachApply"
import { createAdminSupabaseClient } from "./supabase"

/** Postgres: a second open application for one email. */
const DUPLICATE = "23505"
/** The table's own ceiling (`coaching_applications_ceiling`). */
const TABLE_FULL = "54000"

/** "saved"; "duplicate" when that email already has an open one (the person is told "sent" either way); "full" at the ceiling. */
export async function addCoachingApplication(app: CoachApplication): Promise<"saved" | "duplicate" | "full"> {
  const { error } = await createAdminSupabaseClient().from("coaching_applications").insert({
    name: app.name,
    email: app.email,
    quitting: app.quitting,
    why: app.why,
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
    .select("id, name, email, quitting, why, status, created_at, consent_wording_id, consent_given_at")
    .order("created_at", { ascending: false })
    .limit(limit)
  if (error) throw new Error(`coaching applications read failed: ${error.code ?? "unknown"}`)
  return data as StoredCoachingApplication[]
}
