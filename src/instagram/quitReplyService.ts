import "server-only"

import { createHash } from "node:crypto"

import { endTurn, lastAllGaveUp, markReply, rememberAsks, saveMemory, takeTurn, tryLater, waitingReplies, type BotMemory, type NewReply, type Seen } from "@/src/db/instagramRepo"
import { sendEmail, SITE_EMAIL } from "@/src/email/sendEmail"

import { commentsSince, InstagramError, listPosts, renewKey, replyInPublic, sendPrivateReply, whoAmI, type Comment } from "./api"
import { asksForTools, DM_TEXT, PUBLIC_REPLY } from "./words"

/**
 * "COMMENT QUIT" (his ask, 2026-12-28): once a minute, look for new comments that ask for the tools, send each person
 * the link in a private message, then say so under the comment.
 *
 * It asks Instagram each minute instead of being told, because being told needs Meta's approval of the app and reading
 * your own account does not. Off until INSTAGRAM_ACCESS_TOKEN is set on the live site.
 *
 * Instagram's limits: one private message per comment, within 7 days, 750 an hour.
 */
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const TURN_MS = 55_000
/** Stop starting new work after this long: the clock comes back in a minute. */
const WORK_MS = 20_000
/** 12 a minute is 720 an hour, under Instagram's 750. */
const PER_RUN = 12
/** A little short of 7 days, so an answer is never sent too late. */
const ANSWERABLE_MS = 7 * DAY - HOUR
/** Read again this far back, for comments that showed up late. */
const OVERLAP_MS = 10 * MINUTE
/** Waits between tries; after the last one the bot gives up on that comment. */
const RETRY_MS = [2 * MINUTE, 10 * MINUTE, HOUR, 6 * HOUR]
const RENEW_EVERY_MS = 7 * DAY

export type RunResult = { off: true } | { busy: true } | { asked: number; sent: number; failed: number; stopped?: string }

const fingerprint = (key: string) => createHash("sha256").update(key).digest("hex")
const since = (iso: string | null, now: Date) => (iso ? now.getTime() - Date.parse(iso) : Infinity)

export async function runQuitReplyClock(): Promise<RunResult> {
  const setting = process.env.INSTAGRAM_ACCESS_TOKEN?.trim()
  // The live site only: a copy on a computer must never answer real people.
  if (!setting || process.env.VERCEL_ENV !== "production") return { off: true }

  const now = new Date()
  const memory = await takeTurn(now, new Date(now.getTime() + TURN_MS))
  if (!memory) return { busy: true }

  const after: Partial<BotMemory> = {}
  const result = { asked: 0, sent: 0, failed: 0 }
  let trouble: string | null = null
  try {
    const { token, accountId, username } = await account(memory, setting, now)
    const seen: Seen = { ...memory.seen }
    try {
      const found = await findAsks(token, accountId, username, seen, now)
      result.asked = found.asked
      trouble = found.unread
    } finally {
      after.seen = seen
    }
    await answer(token, accountId, now, result)
    if (await lastAllGaveUp(3)) trouble = "the last 3 people who asked got no message"
  } catch (error) {
    trouble = error instanceof InstagramError ? error.message : error instanceof Error ? error.name : "unknown"
    console.error("[instagram] run stopped:", trouble)
  }

  after.failing_since = trouble ? (memory.failing_since ?? now.toISOString()) : null
  if (trouble && since(after.failing_since, now) >= HOUR && since(memory.warned_at, now) >= DAY) {
    if ((await warnOwner(trouble, now)) === "sent") after.warned_at = now.toISOString()
  }
  await endTurn(after)
  return trouble ? { ...result, stopped: trouble } : result
}

/** The key to use and whose it is. A new key in the settings wins over the renewed one; otherwise renew it weekly. */
async function account(memory: BotMemory, setting: string, now: Date) {
  const hash = fingerprint(setting)
  if (memory.setting_hash !== hash || !memory.access_token || !memory.account_id || !memory.username) {
    const me = await whoAmI(setting)
    await saveMemory({ access_token: setting, setting_hash: hash, token_checked_at: now.toISOString(), account_id: me.accountId, username: me.username })
    return { token: setting, ...me }
  }
  let token = memory.access_token
  if (since(memory.token_checked_at, now) >= RENEW_EVERY_MS) {
    try {
      token = await renewKey(token)
      await saveMemory({ access_token: token, token_checked_at: now.toISOString() })
    } catch (error) {
      // The old key still works for weeks; try again in an hour.
      console.error("[instagram] key not renewed:", error instanceof Error ? error.message : "unknown")
      await saveMemory({ token_checked_at: new Date(now.getTime() - RENEW_EVERY_MS + HOUR).toISOString() })
    }
  }
  return { token, accountId: memory.account_id, username: memory.username }
}

/**
 * Read the posts whose comments changed (and each post once an hour), and write down who asked.
 * `unread`: a post that could not be read, said and tried again next minute; the other posts go on.
 */
async function findAsks(token: string, accountId: string, username: string, seen: Seen, now: Date) {
  const posts = await listPosts(token, accountId)
  const listed = new Set(posts.map((p) => p.id))
  for (const id of Object.keys(seen)) if (!listed.has(id)) delete seen[id]

  let asked = 0
  let unread: string | null = null
  for (const post of posts) {
    const last = seen[post.id]
    if (post.comments === 0 || (last && last.count === post.comments && since(last.readAt, now) < HOUR)) continue
    if (Date.now() - now.getTime() > WORK_MS / 2) break
    const oldest = now.getTime() - ANSWERABLE_MS
    const from = new Date(last ? Math.max(oldest, Date.parse(last.readAt) - OVERLAP_MS) : oldest)
    let comments: Comment[]
    try {
      comments = await commentsSince(token, post.id, from)
    } catch (error) {
      if (!(error instanceof InstagramError) || error.kind !== "other") throw error
      unread = error.message
      console.error("[instagram] post not read:", error.message)
      continue
    }
    const asks = comments
      .filter((c) => c.username?.toLowerCase() !== username.toLowerCase() && asksForTools(c.text))
      // Without an id the comment stands for the person: answered once, never mixed up with someone else.
      .map((c): NewReply => ({ comment_id: c.id, media_id: post.id, commenter_id: c.fromId ?? c.id, commented_at: c.at }))
    await rememberAsks(asks)
    asked += asks.length
    seen[post.id] = { count: post.comments, readAt: now.toISOString() }
  }
  return { asked, unread }
}

async function answer(token: string, accountId: string, now: Date, result: { sent: number; failed: number }): Promise<void> {
  for (const ask of await waitingReplies(now, PER_RUN)) {
    if (Date.now() - now.getTime() > WORK_MS) return
    try {
      await sendPrivateReply(token, accountId, ask.comment_id, DM_TEXT)
    } catch (error) {
      // A dead key or "slow down" is not this person's fault: stop, and keep their tries.
      if (error instanceof InstagramError && error.kind !== "other") throw error
      result.failed++
      console.error("[instagram] message not sent:", error instanceof Error ? error.message : "unknown")
      const wait = RETRY_MS[ask.attempts]
      if (wait === undefined) await markReply(ask.comment_id, "gave_up", now)
      else await tryLater(ask.comment_id, ask.attempts + 1, new Date(now.getTime() + wait))
      continue
    }
    await markReply(ask.comment_id, "sent", now)
    result.sent++
    // Nice to have: the person has the link already.
    await replyInPublic(token, ask.comment_id, PUBLIC_REPLY).catch((error: unknown) =>
      console.error("[instagram] public reply not posted:", error instanceof Error ? error.message : "unknown")
    )
  }
}

function warnOwner(trouble: string, now: Date) {
  return sendEmail({
    to: SITE_EMAIL,
    subject: "The Instagram QUIT replies have stopped",
    text: `People who comment QUIT may not be getting the link.\n\nWhat Instagram said: ${trouble}\n\nOpen Claude Code and paste this email. The usual fix is a new Instagram key.`,
    key: `instagram-warning-${now.toISOString().slice(0, 10)}`,
  })
}
