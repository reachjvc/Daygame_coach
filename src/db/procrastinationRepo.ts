/**
 * THE ONLY FILE THAT READS OR WRITES `procrastination_marks`
 * (Procrastination exploration, 2026-12-16).
 *
 * Every call runs on the signed-in person's own connection, so row security
 * fences it; every read also filters `.eq("user_id", userId)` and every write
 * sets `user_id`. Nothing a person typed is ever put in an error message.
 */

import type { ProcrastinationMark } from "@/src/procrastination/procrastinationService"
import { readAllRows } from "./paging"
import { createServerSupabaseClient } from "./supabase"

/** The database refused the mark (a check it holds), not an outage. */
export class MarkRefused extends Error {
  constructor() {
    super("That mark could not be saved")
  }
}

type MarkRow = {
  id: string
  reason: string
  marked_at: string
  time_entry_id: string | null
  task: string | null
  project: string | null
}

const COLUMNS = "id, reason, marked_at, time_entry_id, task, project"

function toMark(r: MarkRow): ProcrastinationMark {
  return {
    id: r.id,
    reason: r.reason,
    markedAt: new Date(r.marked_at).toISOString(),
    task: r.time_entry_id ? { entryId: r.time_entry_id, description: r.task ?? "", project: r.project } : null,
  }
}

/** At most `max` characters, never splitting an emoji in half (which the database would refuse). */
function cut(text: string, max: number): string {
  const chars = Array.from(text)
  return chars.length <= max ? text : chars.slice(0, max).join("")
}

/** Every mark of this person. Paged by id, so more than 1,000 are not cut off. */
export async function readMarks(userId: string): Promise<ProcrastinationMark[]> {
  const supabase = await createServerSupabaseClient()
  const rows = await readAllRows<MarkRow>("your procrastination marks", (from, to) =>
    supabase.from("procrastination_marks").select(COLUMNS).eq("user_id", userId).order("id").range(from, to)
  )
  return rows.map(toMark)
}

/**
 * Save one mark; the database stamps the time. The same id sent twice (a retry
 * after a lost answer) saves once and returns the stored mark.
 */
export async function addMark(
  userId: string,
  input: { id: string; reason: string; task: ProcrastinationMark["task"] }
): Promise<ProcrastinationMark> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase
    .from("procrastination_marks")
    .insert({
      id: input.id,
      user_id: userId,
      reason: input.reason,
      time_entry_id: input.task?.entryId ?? null,
      task: input.task ? cut(input.task.description, 2000) : null,
      project: input.task?.project ? cut(input.task.project, 200) : null,
    })
    .select(COLUMNS)
    .single()
  if (!error) return toMark(data as MarkRow)
  if (error.code === "23505") {
    const again = await supabase.from("procrastination_marks").select(COLUMNS).eq("user_id", userId).eq("id", input.id).maybeSingle()
    if (again.error) throw new Error(`Failed to read the mark back: ${again.error.message}`)
    if (again.data) return toMark(again.data as MarkRow)
    throw new MarkRefused()
  }
  if (error.code && ["23514", "23502", "22P02", "22P05", "22001"].includes(error.code)) throw new MarkRefused()
  throw new Error(`Failed to save the mark: ${error.message}`)
}

/** Undo one mark. True when it was there. */
export async function deleteMark(userId: string, id: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from("procrastination_marks").delete().eq("user_id", userId).eq("id", id).select("id")
  if (error) throw new Error(`Failed to undo the mark: ${error.message}`)
  return (data ?? []).length > 0
}
