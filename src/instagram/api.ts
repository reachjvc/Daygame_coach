import "server-only"

/** THE ONLY FILE THAT TALKS TO INSTAGRAM (Instagram API with Instagram Login, Meta's docs read 2026-12-28). */

const HOST = "https://graph.instagram.com"
const VERSION = "v27.0"
const WAIT_MS = 8000

/** key: the account's key is dead. slow: Instagram asks us to wait. other: this one call failed. */
export type FailKind = "key" | "slow" | "other"

export class InstagramError extends Error {
  constructor(
    readonly kind: FailKind,
    readonly code: number | null,
    status: number
  ) {
    // Numbers only: Instagram's own text can quote a comment or a name.
    super(`Instagram answered ${status}, code ${code ?? "none"}`)
  }
}

const KEY_CODES = new Set([102, 190])
const SLOW_CODES = new Set([4, 17, 32, 341, 368, 613, 80002])

export interface Post {
  id: string
  comments: number
}
export interface Comment {
  id: string
  text: string
  at: string
  fromId: string | null
  username: string | null
}

async function call<T>(token: string, url: string, body?: unknown): Promise<T> {
  const answer = await fetch(url, {
    method: body ? "POST" : "GET",
    // In a header, never in the address, so the key cannot end up in a log of addresses.
    headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(WAIT_MS),
  })
  const data = (await answer.json().catch(() => null)) as (T & { error?: { code?: number } }) | null
  if (answer.ok && data && !data.error) return data
  const code = data?.error?.code ?? null
  const kind = code !== null && KEY_CODES.has(code) ? "key" : answer.status === 429 || (code !== null && SLOW_CODES.has(code)) ? "slow" : "other"
  throw new InstagramError(kind, code, answer.status)
}

export async function whoAmI(token: string): Promise<{ accountId: string; username: string }> {
  const me = await call<{ user_id: string | number; username: string }>(token, `${HOST}/${VERSION}/me?fields=user_id,username`)
  return { accountId: String(me.user_id), username: me.username }
}

/** The newest 100 posts and reels, each with its number of comments. */
export async function listPosts(token: string, accountId: string): Promise<Post[]> {
  const got = await call<{ data?: { id: string; comments_count?: number }[] }>(token, `${HOST}/${VERSION}/${accountId}/media?fields=id,comments_count&limit=100`)
  return (got.data ?? []).map((p) => ({ id: p.id, comments: p.comments_count ?? 0 }))
}

/** Comments on one post, newest first (Instagram's own order), back to `since`. At most 20 pages of 50. */
export async function commentsSince(token: string, postId: string, since: Date): Promise<Comment[]> {
  type Page = { data?: { id: string; text?: string; timestamp: string; username?: string; from?: { id?: string; username?: string } }[]; paging?: { next?: string } }
  const found: Comment[] = []
  let url: string | undefined = `${HOST}/${VERSION}/${postId}/comments?fields=id,text,timestamp,username,from&limit=50`
  for (let page = 0; url && page < 20; page++) {
    const got: Page = await call<Page>(token, url)
    const rows = got.data ?? []
    for (const c of rows) {
      if (Date.parse(c.timestamp) < since.getTime()) continue
      found.push({ id: c.id, text: c.text ?? "", at: c.timestamp, fromId: c.from?.id ?? null, username: c.username ?? c.from?.username ?? null })
    }
    const last = rows.at(-1)
    const next = got.paging?.next
    // The key travels in our header: only ever to Instagram itself.
    url = last && Date.parse(last.timestamp) >= since.getTime() && next?.startsWith(`${HOST}/`) ? next : undefined
  }
  return found
}

/** The one private message Instagram allows per comment. */
export async function sendPrivateReply(token: string, accountId: string, commentId: string, text: string): Promise<void> {
  await call(token, `${HOST}/${VERSION}/${accountId}/messages`, { recipient: { comment_id: commentId }, message: { text } })
}

export async function replyInPublic(token: string, commentId: string, text: string): Promise<void> {
  await call(token, `${HOST}/${VERSION}/${commentId}/replies`, { message: text })
}

/** A fresh key, good for 60 days. Instagram takes the old one in the address only. */
export async function renewKey(token: string): Promise<string> {
  const got = await call<{ access_token: string }>(token, `${HOST}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`)
  return got.access_token
}
