/**
 * TOOLS FOR QUITTING ANSWERS AND THE YES THEY NEED, against the real schema
 * (supabase/migrations/20261218100000_save_with_consent.sql,
 * src/db/quitAnswersRepo.ts, src/db/consentRepo.ts).
 *
 * Answers are saved only for an account whose "quit" yes stands; erasing them
 * deletes the row and takes the yes back.
 */
import { describe, it, expect, vi } from "vitest"
import { newUser } from "@/tests/db/harness"
import { getClient } from "@/tests/integration/setup"
import { forgetQuitAnswers, readQuitAnswers, saveQuitAnswers } from "@/src/db/quitAnswersRepo"
import { giveConsent, hasConsent, standingConsents } from "@/src/db/consentRepo"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)

const first = { qf4: '{"add":"nicotine"}' }
const second = { qf4: '{"add":"nicotine","why":["money"]}' }

/** A new account that ticked the box (the same box on every sign-up). */
async function agreedUser(label: string): Promise<string> {
  const user = await newUser(label)
  await giveConsent(user.id, "site-v1")
  return user.id
}

describe("quit answers", () => {
  it("nothing is saved for an account without a yes", async () => {
    const user = await newUser("quit-answers-no-yes")
    expect(await saveQuitAnswers(user.id, first, null)).toBe("no-consent")
    expect(await readQuitAnswers(user.id)).toBeNull()
  })

  it("after the yes, the answers save and read back for that account only", async () => {
    const userId = await agreedUser("quit-answers-saved")
    const other = await agreedUser("quit-answers-other")
    await saveQuitAnswers(userId, first, null)
    expect((await readQuitAnswers(userId))?.answers).toEqual(first)
    expect(await readQuitAnswers(other)).toBeNull()
  })

  it("a second save replaces the first", async () => {
    const userId = await agreedUser("quit-answers-replace")
    const firstAt = await saveQuitAnswers(userId, first, null)
    expect(await saveQuitAnswers(userId, second, firstAt)).toMatch(/^\d{4}-/)
    expect((await readQuitAnswers(userId))?.answers).toEqual(second)
  })

  it("a save from a browser that has not seen the newest copy is refused, and the newest copy stays", async () => {
    const userId = await agreedUser("quit-answers-stale")
    const firstAt = await saveQuitAnswers(userId, first, null)
    await saveQuitAnswers(userId, second, firstAt)
    expect(await saveQuitAnswers(userId, first, firstAt)).toBe("conflict")
    expect(await saveQuitAnswers(userId, first, null)).toBe("conflict")
    expect((await readQuitAnswers(userId))?.answers).toEqual(second)
  })

  it("deleting erases the row and takes back the yes, so the next save is refused", async () => {
    const userId = await agreedUser("quit-answers-forget")
    await saveQuitAnswers(userId, first, null)
    await forgetQuitAnswers(userId)
    expect(await readQuitAnswers(userId)).toBeNull()
    expect(await hasConsent(userId, "quit")).toBe(false)
    expect(await saveQuitAnswers(userId, second, null)).toBe("no-consent")

    const db = await getClient()
    try {
      const { rows } = await db.query("select count(*)::int as n from public.quit_answers where user_id = $1", [userId])
      expect(rows[0].n).toBe(0)
    } finally {
      await db.end()
    }
  })

  it("a yes taken back stays on record with the words it was given to", async () => {
    const userId = await agreedUser("quit-answers-record")
    await forgetQuitAnswers(userId)
    const db = await getClient()
    try {
      const { rows } = await db.query(
        "select wording_id, withdrawn_at is not null as taken_back from public.consents where user_id = $1 and purpose = 'quit'",
        [userId],
      )
      expect(rows).toEqual([{ wording_id: "site-v1", taken_back: true }])
    } finally {
      await db.end()
    }
  })

  it("the sign-up box's yes covers the quit answers and the other tools", async () => {
    const user = await newUser("quit-answers-site-yes")
    await giveConsent(user.id, "site-v1")
    expect([...(await standingConsents(user.id))].sort()).toEqual(["quit", "tools"])
  })

  it("saying yes twice keeps one standing yes", async () => {
    const userId = await agreedUser("quit-answers-twice")
    await giveConsent(userId, "site-v1")
    const db = await getClient()
    try {
      const { rows } = await db.query("select count(*)::int as n from public.consents where user_id = $1 and purpose = 'quit' and withdrawn_at is null", [userId])
      expect(rows[0].n).toBe(1)
    } finally {
      await db.end()
    }
  })

  it("a sign-up that sends a known wording starts with that yes; an unknown one starts with none", async () => {
    const db = await getClient()
    try {
      const made = await db.query(
        `insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
         values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'consent-signup-' || gen_random_uuid() || '@example.com', $1, now(), now()),
                (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'consent-signup-' || gen_random_uuid() || '@example.com', $2, now(), now())
         returning id`,
        [JSON.stringify({ consent: "site-v1" }), JSON.stringify({ consent: "made-up-v9" })],
      )
      const [known, unknown] = made.rows.map((r: { id: string }) => r.id)
      expect([...(await standingConsents(known))].sort()).toEqual(["quit", "tools"])
      expect((await standingConsents(unknown)).size).toBe(0)
    } finally {
      await db.end()
    }
  })

  it("a signed-in person cannot read or write the tables or call the functions directly", async () => {
    const db = await getClient()
    try {
      const { rows } = await db.query(
        `select has_table_privilege('authenticated', 'public.quit_answers', 'select') as a,
                has_table_privilege('anon', 'public.quit_answers', 'insert') as b,
                has_table_privilege('authenticated', 'public.consents', 'insert') as c,
                has_table_privilege('authenticated', 'public.consent_wordings', 'select') as d,
                has_function_privilege('authenticated', 'public.save_quit_answers(uuid, jsonb, timestamptz)', 'execute') as e,
                has_function_privilege('authenticated', 'public.give_consent(uuid, text)', 'execute') as f,
                has_function_privilege('anon', 'public.forget_quit_answers(uuid)', 'execute') as g`,
      )
      expect(rows[0]).toEqual({ a: false, b: false, c: false, d: false, e: false, f: false, g: false })
    } finally {
      await db.end()
    }
  })
})
