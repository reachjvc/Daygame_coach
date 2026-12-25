/**
 * The only file that reads or writes the feedback flag's notes (`feedback`).
 *
 * IT USES THE SERVICE KEY, like `errorReportRepo.ts`: the table has no access policies at all, so nothing reachable
 * from a browser can touch it. Notes come from people who are mostly not signed in; only the owner's page reads them.
 */

import type { FeedbackNote } from "@/src/feedback/note"

import { readAllRows } from "./paging"
import { createAdminSupabaseClient } from "./server"

export interface StoredFeedback {
  id: string
  created_at: string
  kind: string | null
  body: string
  email: string | null
  path: string
  screen: string | null
  tool: string | null
  device: string | null
  width: number | null
  height: number | null
  from_app: boolean
  user_id: string | null
  status: "new" | "done"
}

/** Keep one note. "full" when the table's ceiling refused it (too many this hour, or too many kept). */
export async function addFeedback(note: FeedbackNote, userId: string | null): Promise<"stored" | "full"> {
  const supabase = createAdminSupabaseClient()
  const { error } = await supabase.from("feedback").insert({
    kind: note.kind,
    body: note.body,
    email: note.email,
    path: note.path,
    screen: note.screen,
    tool: note.tool,
    device: note.device,
    width: note.width,
    height: note.height,
    from_app: note.fromApp,
    user_id: userId,
  })
  if (!error) return "stored"
  if (error.code === "54000") return "full"
  throw new Error(`Could not keep a feedback note: ${error.message}`)
}

/** Every note kept, newest first. The table holds at most 5,000. */
export async function readFeedback(): Promise<StoredFeedback[]> {
  const supabase = createAdminSupabaseClient()
  return readAllRows<StoredFeedback>("feedback", (from, to) =>
    supabase.from("feedback").select("*").order("created_at", { ascending: false }).order("id").range(from, to),
  )
}

/** Mark a note read ("done") or unread ("new"). */
export async function setFeedbackStatus(id: string, status: "new" | "done"): Promise<void> {
  const supabase = createAdminSupabaseClient()
  const { error } = await supabase.from("feedback").update({ status }).eq("id", id)
  if (error) throw new Error(`Could not mark a feedback note: ${error.message}`)
}

/** Delete one note for good. */
export async function deleteFeedback(id: string): Promise<void> {
  const supabase = createAdminSupabaseClient()
  const { error } = await supabase.from("feedback").delete().eq("id", id)
  if (error) throw new Error(`Could not delete a feedback note: ${error.message}`)
}
