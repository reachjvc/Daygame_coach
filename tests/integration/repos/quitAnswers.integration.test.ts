/**
 * TOOLS FOR QUITTING ANSWERS, against the real schema: saved for a visitor or
 * an account, read back, and moved into the account on sign-up or log-in
 * (supabase/migrations/20261217100000_quit_answers.sql, src/db/quitAnswersRepo.ts).
 */
import { describe, it, expect, vi } from "vitest"
import { randomUUID } from "node:crypto"
import { newUser } from "@/tests/db/harness"
import { getClient } from "@/tests/integration/setup"
import { claimQuitAnswers, readQuitAnswers, saveQuitAnswers } from "@/src/db/quitAnswersRepo"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)

const first = { qf4: '{"add":"nicotine"}' }

/** Set when a row was saved, so "newer" never depends on two saves landing in different milliseconds. */
async function savedAt(owner: { visitorId: string } | { userId: string }, at: string): Promise<void> {
  const db = await getClient()
  try {
    const [column, id] = "userId" in owner ? ["user_id", owner.userId] : ["visitor_id", owner.visitorId]
    await db.query(`update public.quit_answers set updated_at = $1 where ${column} = $2`, [at, id])
  } finally {
    await db.end()
  }
}
const second = { qf4: '{"add":"nicotine","why":["money"]}' }

describe("quit answers", () => {
  it("a visitor's answers read back for that visitor only", async () => {
    const visitorId = randomUUID()
    await saveQuitAnswers({ visitorId }, first)
    expect((await readQuitAnswers({ visitorId }))?.answers).toEqual(first)
    expect(await readQuitAnswers({ visitorId: randomUUID() })).toBeNull()
  })

  it("a second save replaces the first", async () => {
    const visitorId = randomUUID()
    await saveQuitAnswers({ visitorId }, first)
    await saveQuitAnswers({ visitorId }, second)
    expect((await readQuitAnswers({ visitorId }))?.answers).toEqual(second)
  })

  it("on sign-up the visitor's answers become the account's", async () => {
    const user = await newUser("quit-answers-moved")
    const visitorId = randomUUID()
    await saveQuitAnswers({ visitorId }, first)
    expect(await claimQuitAnswers(visitorId, user.id)).toBe("moved")
    expect((await readQuitAnswers({ userId: user.id }))?.answers).toEqual(first)
    expect(await readQuitAnswers({ visitorId })).toBeNull()
  })

  it("logging in with newer visitor answers replaces the account's older ones", async () => {
    const user = await newUser("quit-answers-newer-visitor")
    const visitorId = randomUUID()
    await saveQuitAnswers({ userId: user.id }, first)
    await saveQuitAnswers({ visitorId }, second)
    await savedAt({ userId: user.id }, "2026-12-01T10:00:00Z")
    await savedAt({ visitorId }, "2026-12-02T10:00:00Z")
    expect(await claimQuitAnswers(visitorId, user.id)).toBe("merged")
    expect((await readQuitAnswers({ userId: user.id }))?.answers).toEqual(second)
    expect(await readQuitAnswers({ visitorId })).toBeNull()
  })

  it("logging in with older visitor answers keeps the account's newer ones", async () => {
    const user = await newUser("quit-answers-newer-account")
    const visitorId = randomUUID()
    await saveQuitAnswers({ visitorId }, first)
    await saveQuitAnswers({ userId: user.id }, second)
    await savedAt({ visitorId }, "2026-12-01T10:00:00Z")
    await savedAt({ userId: user.id }, "2026-12-02T10:00:00Z")
    expect(await claimQuitAnswers(visitorId, user.id)).toBe("merged")
    expect((await readQuitAnswers({ userId: user.id }))?.answers).toEqual(second)
  })

  it("a visitor with nothing saved moves nothing", async () => {
    const user = await newUser("quit-answers-none")
    expect(await claimQuitAnswers(randomUUID(), user.id)).toBe("none")
    expect(await readQuitAnswers({ userId: user.id })).toBeNull()
  })

  it("the database refuses a row with two owners (quit_answers_one_owner)", async () => {
    const user = await newUser("quit-answers-two-owners")
    const db = await getClient()
    try {
      await expect(
        db.query("insert into public.quit_answers (visitor_id, user_id, answers) values ($1, $2, '{}')", [randomUUID(), user.id]),
      ).rejects.toMatchObject({ constraint: "quit_answers_one_owner" })
    } finally {
      await db.end()
    }
  })

  it("a signed-in person cannot read or write the table directly", async () => {
    const db = await getClient()
    try {
      const { rows } = await db.query(
        "select has_table_privilege('authenticated', 'public.quit_answers', 'select') as r, has_table_privilege('anon', 'public.quit_answers', 'insert') as w, has_function_privilege('authenticated', 'public.claim_quit_answers(uuid, uuid)', 'execute') as c",
      )
      expect(rows[0]).toEqual({ r: false, w: false, c: false })
    } finally {
      await db.end()
    }
  })
})
