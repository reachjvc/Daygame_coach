// @vitest-environment node
/** The "Comment QUIT" bot, against a pretend Instagram and a pretend database. The real rows: tests/integration/db/instagramReplies. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { BotMemory, NewReply } from "@/src/db/instagramRepo"

const NOW = new Date("2026-12-28T12:00:00Z")
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString()
const DAY = 24 * 60

type Row = NewReply & { status: string; attempts: number; next: number }
const db = vi.hoisted(() => ({ memory: {} as BotMemory, rows: new Map<string, Row>(), busy: false }))
const email = vi.hoisted(() => vi.fn())

vi.mock("@/src/email/sendEmail", () => ({ sendEmail: email, SITE_EMAIL: "owner@example.com" }))
vi.mock("@/src/db/instagramRepo", () => ({
  takeTurn: async () => (db.busy ? null : structuredClone(db.memory)),
  saveMemory: async (m: Partial<BotMemory>) => void Object.assign(db.memory, m),
  endTurn: async (m: Partial<BotMemory>) => void Object.assign(db.memory, m),
  rememberAsks: async (asks: NewReply[]) => {
    for (const a of asks) {
      if ([...db.rows.values()].some((r) => r.media_id === a.media_id && r.commenter_id === a.commenter_id)) continue
      db.rows.set(a.comment_id, { ...a, status: "waiting", attempts: 0, next: 0 })
    }
  },
  waitingReplies: async (now: Date, limit: number) => [...db.rows.values()].filter((r) => r.status === "waiting" && r.next <= now.getTime()).slice(0, limit),
  markReply: async (id: string, status: string) => void (db.rows.get(id)!.status = status),
  tryLater: async (id: string, attempts: number, at: Date) => void Object.assign(db.rows.get(id)!, { attempts, next: at.getTime() }),
  lastAllGaveUp: async (n: number) => {
    const done = [...db.rows.values()].filter((r) => r.status !== "waiting").slice(-n)
    return done.length === n && done.every((r) => r.status === "gave_up")
  },
}))

import { runQuitReplyClock } from "@/src/instagram/quitReplyService"

/** Pretend Instagram: comments per post, what was sent, and an optional refusal for an address. */
let posts: Record<string, { id: string; text: string; timestamp: string; username: string; from?: { id: string } }[]>
let calls: { path: string; body: unknown; key: string | null }[]
let refuse: (path: string) => { status: number; code: number } | null

const comment = (id: string, text: string, who = `man-${id}`, minutes = 1) => ({ id, text, timestamp: ago(minutes), username: who, from: { id: `id-${who}` } })
const messages = () => calls.filter((c) => c.path.endsWith("/messages"))
const publicReplies = () => calls.filter((c) => c.path.endsWith("/replies"))

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] })
  vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "first-key")
  vi.stubEnv("VERCEL_ENV", "production")
  vi.spyOn(console, "error").mockImplementation(() => {})
  db.memory = { access_token: null, setting_hash: null, token_checked_at: null, account_id: null, username: null, seen: {}, failing_since: null, warned_at: null }
  db.rows.clear()
  db.busy = false
  email.mockReset().mockResolvedValue("sent")
  posts = {}
  calls = []
  refuse = () => null
  vi.stubGlobal("fetch", async (address: string, init: RequestInit) => {
    const url = new URL(address)
    const path = url.pathname.replace("/v27.0", "")
    calls.push({ path, body: init.body ? JSON.parse(String(init.body)) : null, key: new Headers(init.headers).get("authorization") })
    const no = refuse(path)
    if (no) return Response.json({ error: { code: no.code, message: "a private name" } }, { status: no.status })
    if (path === "/me") return Response.json({ user_id: "178", username: "10kdaysclub" })
    if (path === "/refresh_access_token") return Response.json({ access_token: "renewed-key" })
    if (path === "/178/media") return Response.json({ data: Object.entries(posts).map(([id, c]) => ({ id, comments_count: c.length })) })
    if (path.endsWith("/comments")) return Response.json({ data: posts[path.split("/")[1]!] })
    return Response.json({ id: "ok" })
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("the Comment QUIT bot", () => {
  it("sends the link to the one who asked, then says so under the comment", async () => {
    posts = { reel: [comment("c1", "QUIT"), comment("c2", "great video")] }
    expect(await runQuitReplyClock()).toEqual({ asked: 1, sent: 1, failed: 0 })
    expect(messages()).toEqual([expect.objectContaining({ path: "/178/messages", body: { recipient: { comment_id: "c1" }, message: { text: expect.stringContaining("10kdaysclub.com/quit") } } })])
    expect(publicReplies().map((c) => c.path)).toEqual(["/c1/replies"])
  })

  it("answers a person once per post, however often he asks and however often it looks", async () => {
    posts = { reel: [comment("c1", "QUIT", "sam"), comment("c2", "quit!!", "sam")] }
    await runQuitReplyClock()
    posts.reel!.push(comment("c3", "QUIT", "sam"))
    await runQuitReplyClock()
    expect(messages()).toHaveLength(1)
  })

  it("never answers the account's own comments", async () => {
    posts = { reel: [comment("c1", "Comment QUIT", "10kdaysclub")] }
    await runQuitReplyClock()
    expect(messages()).toHaveLength(0)
  })

  it("leaves comments older than Instagram's 7 days alone", async () => {
    posts = { reel: [comment("new", "QUIT", "a", 6 * DAY), comment("old", "QUIT", "b", 8 * DAY)] }
    await runQuitReplyClock()
    expect(messages().map((m) => (m.body as { recipient: { comment_id: string } }).recipient.comment_id)).toEqual(["new"])
  })

  it("sends at most 12 a minute, and the rest the next minute", async () => {
    posts = { reel: Array.from({ length: 15 }, (_, i) => comment(`c${i}`, "QUIT")) }
    expect(await runQuitReplyClock()).toMatchObject({ sent: 12 })
    expect(await runQuitReplyClock()).toMatchObject({ sent: 3 })
  })

  it("tries a refused message again later, and gives up after five tries", async () => {
    posts = { reel: [comment("c1", "QUIT")] }
    refuse = (path) => (path.endsWith("/messages") ? { status: 400, code: 100 } : null)
    for (let day = 0; day < 8; day++) {
      vi.setSystemTime(NOW.getTime() + day * 7 * 60 * 60_000)
      await runQuitReplyClock()
    }
    expect(messages()).toHaveLength(5)
    expect(db.rows.get("c1")!.status).toBe("gave_up")
    expect(publicReplies()).toHaveLength(0)
  })

  it("keeps everyone's tries when Instagram says slow down", async () => {
    posts = { reel: [comment("c1", "QUIT"), comment("c2", "QUIT")] }
    refuse = (path) => (path.endsWith("/messages") ? { status: 400, code: 613 } : null)
    await runQuitReplyClock()
    expect(messages()).toHaveLength(1)
    expect([...db.rows.values()].map((r) => [r.status, r.attempts])).toEqual([["waiting", 0], ["waiting", 0]])
  })

  it("goes on with the other posts when one cannot be read", async () => {
    posts = { gone: [comment("c1", "QUIT")], reel: [comment("c2", "QUIT")] }
    refuse = (path) => (path === "/gone/comments" ? { status: 400, code: 100 } : null)
    expect(await runQuitReplyClock()).toMatchObject({ sent: 1, stopped: expect.any(String) })
  })

  it("renews the key once a week and uses the new one", async () => {
    await runQuitReplyClock()
    vi.setSystemTime(NOW.getTime() + 8 * DAY * 60_000)
    await runQuitReplyClock()
    expect(calls.at(-1)).toMatchObject({ path: "/178/media", key: "Bearer renewed-key" })
  })

  it("takes a new key from the settings over the old one", async () => {
    await runQuitReplyClock()
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "second-key")
    await runQuitReplyClock()
    expect(calls.at(-1)!.key).toBe("Bearer second-key")
  })

  it("emails the owner after an hour of trouble, once a day, without Instagram's own words", async () => {
    refuse = () => ({ status: 400, code: 190 })
    for (const minutes of [0, 30, 61, 90]) {
      vi.setSystemTime(NOW.getTime() + minutes * 60_000)
      await runQuitReplyClock()
    }
    expect(email).toHaveBeenCalledTimes(1)
    expect(email.mock.calls[0]![0].text).not.toContain("a private name")
  })

  it("does nothing while another run is at it, without a key, or away from the live site", async () => {
    db.busy = true
    expect(await runQuitReplyClock()).toEqual({ busy: true })
    db.busy = false
    vi.stubEnv("VERCEL_ENV", "preview")
    expect(await runQuitReplyClock()).toEqual({ off: true })
    vi.stubEnv("VERCEL_ENV", "production")
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "")
    expect(await runQuitReplyClock()).toEqual({ off: true })
    expect(calls).toHaveLength(0)
  })
})
