/**
 * THE ONLY FILE THAT READS OR WRITES `instagram_replies` AND `instagram_bot`
 * (supabase/migrations/20261228120000_instagram_quit_reply.sql). Service role: the tables have no client rights.
 */
import { createAdminSupabaseClient } from "./supabase"

export type Seen = Record<string, { count: number; readAt: string }>

export interface BotMemory {
  access_token: string | null
  setting_hash: string | null
  token_checked_at: string | null
  account_id: string | null
  username: string | null
  seen: Seen
  failing_since: string | null
  warned_at: string | null
}

export interface NewReply {
  comment_id: string
  media_id: string
  commenter_id: string
  commented_at: string
}
export type WaitingReply = Pick<NewReply, "comment_id"> & { attempts: number }

const MEMORY = "access_token, setting_hash, token_checked_at, account_id, username, seen, failing_since, warned_at"

function check(what: string, error: { code?: string } | null): void {
  if (error) throw new Error(`instagram ${what} failed: ${error.code ?? "unknown"}`)
}

/** Take the bot's turn until `until`. Null while another run has it, so two runs never answer the same person. */
export async function takeTurn(now: Date, until: Date): Promise<BotMemory | null> {
  const { data, error } = await createAdminSupabaseClient()
    .from("instagram_bot")
    .update({ running_until: until.toISOString() })
    .eq("id", 1)
    .or(`running_until.is.null,running_until.lt.${now.toISOString()}`)
    .select(MEMORY)
    .maybeSingle()
  check("turn", error)
  return data as BotMemory | null
}

export async function saveMemory(memory: Partial<BotMemory>): Promise<void> {
  const { error } = await createAdminSupabaseClient().from("instagram_bot").update(memory).eq("id", 1)
  check("memory save", error)
}

export async function endTurn(memory: Partial<BotMemory>): Promise<void> {
  const { error } = await createAdminSupabaseClient()
    .from("instagram_bot")
    .update({ ...memory, running_until: null })
    .eq("id", 1)
  check("turn end", error)
}

/** Write down who asked. A comment already known, or a person who already asked under that post, changes nothing. */
export async function rememberAsks(asks: NewReply[]): Promise<void> {
  if (!asks.length) return
  const table = () => createAdminSupabaseClient().from("instagram_replies")
  const options = { ignoreDuplicates: true, onConflict: "media_id,commenter_id" }
  const { error } = await table().upsert(asks, options)
  if (error?.code !== "23505") return check("asks save", error)
  // A known comment that now names its writer differently: one such row must not keep the others out.
  for (const ask of asks) {
    const one = await table().upsert(ask, options)
    if (one.error?.code !== "23505") check("ask save", one.error)
  }
}

export async function waitingReplies(now: Date, limit: number): Promise<WaitingReply[]> {
  const { data, error } = await createAdminSupabaseClient()
    .from("instagram_replies")
    .select("comment_id, attempts")
    .eq("status", "waiting")
    .lte("next_try_at", now.toISOString())
    .order("commented_at")
    .order("comment_id")
    .limit(limit)
  check("waiting read", error)
  return (data ?? []) as WaitingReply[]
}

export async function markReply(commentId: string, status: "sent" | "gave_up", now: Date): Promise<void> {
  const { error } = await createAdminSupabaseClient()
    .from("instagram_replies")
    .update({ status, done_at: now.toISOString() })
    .eq("comment_id", commentId)
  check("reply mark", error)
}

export async function tryLater(commentId: string, attempts: number, at: Date): Promise<void> {
  const { error } = await createAdminSupabaseClient()
    .from("instagram_replies")
    .update({ attempts, next_try_at: at.toISOString() })
    .eq("comment_id", commentId)
  check("retry save", error)
}

/** Were the last `n` people all left without an answer? Then something is wrong with the bot, not with one person. */
export async function lastAllGaveUp(n: number): Promise<boolean> {
  const { data, error } = await createAdminSupabaseClient()
    .from("instagram_replies")
    .select("status")
    .neq("status", "waiting")
    .order("done_at", { ascending: false })
    .limit(n)
  check("last read", error)
  return data?.length === n && data.every((r) => r.status === "gave_up")
}
