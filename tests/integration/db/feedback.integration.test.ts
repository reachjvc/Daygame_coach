/**
 * THE FEEDBACK FLAG'S TABLE (20261225120000_feedback.sql), through the repo the route uses (src/db/feedbackRepo.ts).
 *
 * What matters: no browser, signed in or not, may read or write a note; the server keeps one and reads it back; the
 * database refuses a note that says nothing; a ceiling on new notes per hour; a signed-in visitor's notes go with
 * his account. Runs on the TEST backend only. The ceiling test plants rows inside a transaction that is rolled back.
 */
import { afterAll, describe, expect, test, vi } from "vitest"
import { createClient } from "@supabase/supabase-js"
import { getClient } from "../setup"
import { admin, newUser, stackEnv } from "@/tests/db/harness"
import { addFeedback, deleteFeedback, readFeedback, setFeedbackStatus } from "@/src/db/feedbackRepo"
import { parseFeedback } from "@/src/feedback/note"

vi.mock("@/src/db/supabase", async (importOriginal) => (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal()))

const MARK = `/feedback-test-${Math.random().toString(36).slice(2, 10)}`
const note = (body: string) => parseFeedback({ kind: "idea", body, path: MARK, width: 390, height: 844 })!

/** Every row this file commits goes again: the table takes only 60 new ones an hour. */
afterAll(async () => {
  const db = await getClient()
  try {
    await db.query(`DELETE FROM public.feedback WHERE path LIKE '/feedback-test-%'`)
  } finally {
    await db.end()
  }
})

describe("the feedback table", () => {
  test("a browser, signed out or in, can neither write a note nor read one", async () => {
    const env = stackEnv()
    const anon = createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false } })
    expect((await anon.from("feedback").insert({ path: MARK, body: "x" })).error).not.toBeNull()
    expect((await anon.from("feedback").select("id").limit(1)).error).not.toBeNull()
    const me = await newUser("feedback")
    expect((await me.client.from("feedback").insert({ path: MARK, body: "x" })).error).not.toBeNull()
    expect((await me.client.from("feedback").select("id").limit(1)).error).not.toBeNull()
  })

  test("the server keeps a note and reads it back", async () => {
    expect(await addFeedback(note("keep me"), null)).toBe("stored")
    const mine = (await readFeedback()).filter((n) => n.path === MARK && n.body === "keep me")
    expect(mine).toMatchObject([{ kind: "idea", device: "phone", width: 390, status: "new", user_id: null }])
  })

  test("he marks a note read, then deletes it", async () => {
    expect(await addFeedback(note("read me"), null)).toBe("stored")
    const id = (await readFeedback()).find((n) => n.path === MARK && n.body === "read me")!.id
    await setFeedbackStatus(id, "done")
    expect((await readFeedback()).find((n) => n.id === id)?.status).toBe("done")
    await deleteFeedback(id)
    expect((await readFeedback()).some((n) => n.id === id)).toBe(false)
  })

  test("the database refuses a note with no kind and no words", async () => {
    const { error } = await admin().from("feedback").insert({ path: MARK, body: "  " })
    expect(error?.message).toContain("feedback_says_something")
  })

  test("a signed-in visitor's notes go when his account is deleted", async () => {
    const me = await newUser("feedback")
    expect(await addFeedback(note("mine"), me.id)).toBe("stored")
    await admin().auth.admin.deleteUser(me.id)
    const { data } = await admin().from("feedback").select("id").eq("user_id", me.id)
    expect(data).toEqual([])
  })

  test("past 60 new notes in an hour the next is refused (54000)", async () => {
    const db = await getClient()
    try {
      await db.query("BEGIN")
      // One by one, so notes already kept this hour (other tests, other runs) count too: the 61st at the latest is refused.
      let err: { code?: string } | null = null
      for (let i = 0; i < 61 && !err; i++) {
        err = await db.query(`INSERT INTO public.feedback (path, body) VALUES ($1, 'n')`, [MARK]).then(() => null, (e: { code?: string }) => e)
      }
      expect(err?.code).toBe("54000")
    } finally {
      await db.query("ROLLBACK").catch(() => {})
      await db.end()
    }
  })
})
