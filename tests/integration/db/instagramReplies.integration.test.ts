/**
 * THE INSTAGRAM BOT'S TABLES (20261228120000_instagram_quit_reply.sql), through the functions the bot uses.
 * Runs on the TEST backend only.
 */
import { randomUUID } from "node:crypto"
import { afterAll, describe, expect, test, vi } from "vitest"

import { getClient } from "../setup"
import { admin, newUser } from "@/tests/db/harness"

vi.mock("@/src/db/supabase", async (importOriginal) => (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal()))

import { endTurn, markReply, rememberAsks, saveMemory, takeTurn, tryLater } from "@/src/db/instagramRepo"

const RUN = `igtest-${randomUUID()}`
const ask = (comment: string, person: string) => ({ comment_id: `${RUN}-${comment}`, media_id: RUN, commenter_id: person, commented_at: new Date().toISOString() })
const rows = async () => {
  const { data, error } = await admin().from("instagram_replies").select("comment_id, status, attempts, done_at").eq("media_id", RUN).order("comment_id")
  if (error) throw error
  return data
}

afterAll(async () => {
  const db = await getClient()
  try {
    await db.query("DELETE FROM public.instagram_replies WHERE media_id = $1", [RUN])
  } finally {
    await db.end()
  }
})

describe("the Instagram bot's tables", () => {
  test("a signed-in browser can read neither table", async () => {
    const { client } = await newUser("ig-reader")
    expect((await client.from("instagram_bot").select("access_token")).error?.code).toBe("42501")
    expect((await client.from("instagram_replies").select("comment_id")).error?.code).toBe("42501")
  })

  test("one row per person and post, and a clash does not keep new people out", async () => {
    await rememberAsks([ask("a", "sam"), ask("b", "sam")])
    await rememberAsks([ask("a", "sam-under-another-id"), ask("c", "tom")])
    expect((await rows()).map((r) => r.comment_id)).toEqual([`${RUN}-a`, `${RUN}-c`])
  })

  test("a try is counted, and a sent answer is closed with its time", async () => {
    await rememberAsks([ask("d", "kim")])
    await tryLater(`${RUN}-d`, 1, new Date())
    await markReply(`${RUN}-d`, "sent", new Date())
    const row = (await rows()).find((r) => r.comment_id === `${RUN}-d`)
    expect(row).toMatchObject({ status: "sent", attempts: 1, done_at: expect.any(String) })
  })

  test("only one run has the turn, until it ends or its time is up", async () => {
    const now = new Date()
    const later = (s: number) => new Date(now.getTime() + s * 1000)
    await endTurn({})
    expect(await takeTurn(now, later(55))).not.toBeNull()
    expect(await takeTurn(later(1), later(56))).toBeNull()
    expect(await takeTurn(later(60), later(115))).not.toBeNull()
    await endTurn({})
    expect(await takeTurn(later(61), later(116))).not.toBeNull()
    await endTurn({})
  })

  test("its clock calls every ten minutes until a key is known, then every minute", async () => {
    const due = async (minute: string) => {
      const { data, error } = await admin().rpc("instagram_bot_due", { p_now: `2026-12-28T12:${minute}:00Z` })
      if (error) throw error
      return data
    }
    await saveMemory({ setting_hash: null })
    expect([await due("20"), await due("21")]).toEqual([true, false])
    await saveMemory({ setting_hash: "test" })
    expect([await due("20"), await due("21")]).toEqual([true, true])
    await saveMemory({ setting_hash: null })
  })

  test("the clock job is on, and it can call the site", async () => {
    const db = await getClient()
    try {
      const { rows: jobs } = await db.query("select schedule, active from cron.job where jobname = 'instagram-clock'")
      expect(jobs).toEqual([{ schedule: "* * * * *", active: true }])
      await expect(db.query("select public.instagram_clock_tick()")).resolves.toBeDefined()
    } finally {
      await db.end()
    }
  })

  test("what the bot remembers is there at its next turn", async () => {
    const seen = { [RUN]: { count: 3, readAt: "2026-12-28T12:00:00.000Z" } }
    await saveMemory({ access_token: "test-key", account_id: "178", username: "test" })
    await endTurn({ seen })
    const now = new Date()
    expect(await takeTurn(now, new Date(now.getTime() + 55_000))).toMatchObject({ access_token: "test-key", account_id: "178", username: "test", seen })
    await endTurn({ access_token: null, account_id: null, username: null, seen: {} })
  })
})
