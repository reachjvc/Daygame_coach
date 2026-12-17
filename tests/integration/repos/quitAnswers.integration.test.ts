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
const second = { qf4: '{"add":"nicotine","why":["money"]}' }

describe("quit answers", () => {
  it("a visitor's answers read back for that visitor only", async () => {
    const visitorId = randomUUID()
    await saveQuitAnswers({ visitorId }, first, null)
    expect((await readQuitAnswers({ visitorId }))?.answers).toEqual(first)
    expect(await readQuitAnswers({ visitorId: randomUUID() })).toBeNull()
  })

  it("a second save replaces the first", async () => {
    const visitorId = randomUUID()
    const firstAt = await saveQuitAnswers({ visitorId }, first, null)
    expect(await saveQuitAnswers({ visitorId }, second, firstAt)).not.toBe("conflict")
    expect((await readQuitAnswers({ visitorId }))?.answers).toEqual(second)
  })

  it("a save from a browser that has not seen the newest copy is refused, and the newest copy stays", async () => {
    const visitorId = randomUUID()
    const firstAt = await saveQuitAnswers({ visitorId }, first, null)
    await saveQuitAnswers({ visitorId }, second, firstAt)
    expect(await saveQuitAnswers({ visitorId }, first, firstAt)).toBe("conflict")
    expect(await saveQuitAnswers({ visitorId }, first, null)).toBe("conflict")
    expect((await readQuitAnswers({ visitorId }))?.answers).toEqual(second)
  })

  it("on sign-up the visitor's answers become the account's", async () => {
    const user = await newUser("quit-answers-moved")
    const visitorId = randomUUID()
    await saveQuitAnswers({ visitorId }, first, null)
    expect(await claimQuitAnswers(visitorId, user.id)).toBe("moved")
    expect((await readQuitAnswers({ userId: user.id }))?.answers).toEqual(first)
    expect(await readQuitAnswers({ visitorId })).toBeNull()
  })

  it("logging in to an account that already has answers keeps the account's and drops the visitor's", async () => {
    const user = await newUser("quit-answers-account-kept")
    const visitorId = randomUUID()
    await saveQuitAnswers({ userId: user.id }, first, null)
    await saveQuitAnswers({ visitorId }, second, null)
    expect(await claimQuitAnswers(visitorId, user.id)).toBe("kept")
    expect((await readQuitAnswers({ userId: user.id }))?.answers).toEqual(first)
    expect(await readQuitAnswers({ visitorId })).toBeNull()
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
