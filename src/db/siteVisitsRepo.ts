/**
 * The only file that reads or writes the visitor count (`site_visits`, `site_daily_*`).
 *
 * IT USES THE SERVICE KEY, like `errorReportRepo.ts`: the tables have no access policies at all, so nothing reachable
 * from a browser can touch them. Visits come from people who are not signed in; only the owner's dashboard reads.
 */

import type { Device } from "@/src/visits/device"
import { stepLines, type VisitBatch } from "@/src/visits/events"

import { readAllRows } from "./paging"
import { createAdminSupabaseClient } from "./server"

/** What the table answers when it is full (the `site_visits_ceiling` trigger). */
const TABLE_FULL = "54000"

export interface VisitMeta {
  device: Device | null
  country: string | null
}

/** Add a batch of steps to its visit. False when the table is full (the batch is dropped, never an error). */
export async function addVisitSteps(batch: VisitBatch, meta: VisitMeta): Promise<boolean> {
  const supabase = createAdminSupabaseClient()
  const { error } = await supabase.rpc("site_visit_add", {
    p_id: batch.id,
    p_kind: batch.kind,
    p_src: batch.src,
    p_ref: batch.ref,
    p_device: meta.device,
    p_country: meta.country,
    p_addiction: batch.addiction,
    p_steps: stepLines(batch.steps),
  })
  if (error?.code === TABLE_FULL) return false
  if (error) throw new Error(`Could not add visit steps: ${error.message}`)
  return true
}

export interface VisitRow {
  id: string
  kind: "quit" | "site"
  started_at: string
  src: string | null
  ref: string | null
  device: string | null
  country: string | null
  addiction: string | null
  steps: string
}

/** Every visit started since `since` (ISO time), oldest first. At most 40,000 exist (the table's ceiling). */
export async function readVisitsSince(since: string): Promise<VisitRow[]> {
  const supabase = createAdminSupabaseClient()
  return readAllRows<VisitRow>("visits", (from, to) =>
    supabase
      .from("site_visits")
      .select("id, kind, started_at, src, ref, device, country, addiction, steps")
      .gte("started_at", since)
      .order("started_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to),
  )
}

export interface DailyVisitsRow {
  day: string
  kind: string
  src: string
  ref: string
  device: string
  country: string
  addiction: string
  visits: number
}

/** The daily totals of visits older than 30 days (kept after the visits themselves are gone). */
export async function readDailyVisitsSince(sinceDay: string): Promise<DailyVisitsRow[]> {
  const supabase = createAdminSupabaseClient()
  return readAllRows<DailyVisitsRow>("daily visit totals", (from, to) =>
    supabase
      .from("site_daily_visits")
      .select("day, kind, src, ref, device, country, addiction, visits")
      .gte("day", sinceDay)
      .order("day", { ascending: true })
      .order("kind")
      .order("src")
      .order("ref")
      .order("device")
      .order("country")
      .order("addiction")
      .range(from, to),
  )
}
