/**
 * THE ONLY FILE THAT READS OR WRITES HIS CALLS: `coaching_calls`, `coaching_weekly_off`, `coaching_day_hours` and
 * `coaching_settings` (supabase/migrations/20261227100000_coaching_calls.sql).
 *
 * Service role, because the tables have no client rights: who may do what is decided above it, in
 * src/coaching/calls/callService.ts (his own calls) and app/admin/coaching (the owner's).
 */
import type { Call, CallStatus } from "@/src/coaching/calls/bank"
import type { MailCall } from "@/src/coaching/calls/callMail"
import type { CallKind } from "@/src/coaching/calls/rules"
import type { Busy, Hours } from "@/src/coaching/calls/slots"

import { readAllRows } from "./paging"
import { createAdminSupabaseClient } from "./supabase"

export interface StoredCall extends Call, MailCall {
  application_id: string
  user_id: string
  kind: CallKind
  busy_until: string
  created_at: string
}

const COLUMNS =
  "id, application_id, user_id, kind, seat, starts_at, ends_at, busy_until, status, time_zone, calendar_uid, calendar_sequence, created_at"

const fail = (what: string, error: { code?: string }) => new Error(`${what} failed: ${error.code ?? "unknown"}`)

export async function meetLink(): Promise<string | null> {
  const { data, error } = await createAdminSupabaseClient().from("coaching_settings").select("meet_link").maybeSingle()
  if (error) throw fail("coaching settings read", error)
  return data?.meet_link ?? null
}

/** Null takes the link away, which closes booking. */
export async function saveMeetLink(link: string | null): Promise<void> {
  const { error } = await createAdminSupabaseClient().from("coaching_settings").upsert({ only_row: true, meet_link: link, updated_at: new Date().toISOString() })
  if (error) throw fail("coaching settings save", error)
}

export async function blockedHours(fromDay: string): Promise<Hours> {
  const db = createAdminSupabaseClient()
  const [weekly, days] = await Promise.all([
    db.from("coaching_weekly_off").select("weekday, hour").order("weekday").order("hour"),
    readAllRows<Hours["days"][number]>("coaching_day_hours", (from, to) =>
      db.from("coaching_day_hours").select("day, hour, off").gte("day", fromDay).order("day").order("hour").range(from, to),
    ),
  ])
  if (weekly.error) throw fail("coaching weekly hours read", weekly.error)
  return { weekly: weekly.data, days }
}

/** These hours of this one date: blocked or open, whatever the week says. */
export async function setDayHours(day: string, hours: readonly number[], off: boolean): Promise<void> {
  const { error } = await createAdminSupabaseClient()
    .from("coaching_day_hours")
    .upsert(hours.map((hour) => ({ day, hour, off })))
  if (error) throw fail("coaching day hours save", error)
}

/** These hours of this weekday, every week from now on. Dates that said something else for them follow the week again. */
export async function setWeeklyHours(weekday: number, dates: readonly string[], hours: readonly number[], off: boolean): Promise<void> {
  const db = createAdminSupabaseClient()
  const week = off
    ? await db.from("coaching_weekly_off").upsert(hours.map((hour) => ({ weekday, hour })))
    : await db.from("coaching_weekly_off").delete().eq("weekday", weekday).in("hour", [...hours])
  if (week.error) throw fail("coaching weekly hours save", week.error)
  if (dates.length === 0) return
  const { error } = await db.from("coaching_day_hours").delete().in("day", [...dates]).in("hour", [...hours])
  if (error) throw fail("coaching day hours clear", error)
}

/** Every booked call that is not over, whoever it is with. */
export async function bookedCalls(now: Date): Promise<(StoredCall & Busy)[]> {
  const db = createAdminSupabaseClient()
  return readAllRows<StoredCall>("coaching_calls", (from, to) =>
    db.from("coaching_calls").select(COLUMNS).eq("status", "booked").gt("busy_until", now.toISOString()).order("starts_at").order("id").range(from, to),
  )
}

export async function callsOf(applicationIds: readonly string[]): Promise<StoredCall[]> {
  if (applicationIds.length === 0) return []
  const db = createAdminSupabaseClient()
  return readAllRows<StoredCall>("coaching_calls", (from, to) =>
    db.from("coaching_calls").select(COLUMNS).in("application_id", [...applicationIds]).neq("status", "moved").order("starts_at").order("id").range(from, to),
  )
}

export async function callById(id: string): Promise<StoredCall | null> {
  const { data, error } = await createAdminSupabaseClient().from("coaching_calls").select(COLUMNS).eq("id", id).maybeSingle()
  if (error) throw fail("coaching call read", error)
  return data as StoredCall | null
}

export interface Booking {
  applicationId: string
  userId: string
  kind: CallKind
  seat: number
  startsAt: string
  endsAt: string
  busyUntil: string
  timeZone: string
  maxPerDay: number
  replaces: string | null
  moveBefore: Date
}

/** "taken": gone since he looked. "already": this call of his has a time already, booked in another tab. "late": too late to move. */
export async function bookCall(b: Booking): Promise<StoredCall | "taken" | "already" | "late"> {
  const { data, error } = await createAdminSupabaseClient().rpc("coaching_book_call", {
    p_application: b.applicationId,
    p_user: b.userId,
    p_kind: b.kind,
    p_seat: b.seat,
    p_starts: b.startsAt,
    p_ends: b.endsAt,
    p_busy_until: b.busyUntil,
    p_time_zone: b.timeZone,
    p_max_per_day: b.maxPerDay,
    p_replaces: b.replaces,
    p_move_before: b.moveBefore.toISOString(),
  })
  if (error) throw fail("coaching call booking", error)
  const answer = data as { result: "booked" | "taken" | "already" | "late"; call?: StoredCall }
  return answer.result === "booked" ? answer.call! : answer.result
}

/** Change what became of a call, only if it still is what the caller saw. Null when it was not. */
export async function setCallStatus(id: string, from: readonly CallStatus[], to: CallStatus): Promise<StoredCall | null> {
  const { data, error } = await createAdminSupabaseClient().from("coaching_calls").update({ status: to }).eq("id", id).in("status", [...from]).select(COLUMNS).maybeSingle()
  if (error) throw fail("coaching call update", error)
  return data as StoredCall | null
}

/** Booked calls that start before `before` and have not had this reminder. */
export async function callsToRemind(which: "day" | "soon", now: Date, before: Date): Promise<StoredCall[]> {
  const { data, error } = await createAdminSupabaseClient()
    .from("coaching_calls")
    .select(COLUMNS)
    .eq("status", "booked")
    .is(which === "day" ? "day_reminder_at" : "soon_reminder_at", null)
    .gt("starts_at", now.toISOString())
    .lte("starts_at", before.toISOString())
    .order("starts_at")
    .limit(50)
  if (error) throw fail("coaching reminders read", error)
  return data as StoredCall[]
}

export async function markReminded(id: string, which: "day" | "soon", at: Date): Promise<void> {
  const { error } = await createAdminSupabaseClient()
    .from("coaching_calls")
    .update({ [which === "day" ? "day_reminder_at" : "soon_reminder_at"]: at.toISOString() })
    .eq("id", id)
  if (error) throw fail("coaching reminder save", error)
}
