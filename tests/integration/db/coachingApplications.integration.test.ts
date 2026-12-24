/**
 * "TALK TO A COACH": THE APPLICATIONS TABLE (20261224120000_coaching_applications.sql).
 *
 * It holds a man's email and what he wants to quit (health data), so what matters is who can reach it and what it
 * refuses: no browser, signed in or not, may read or write a row; the database itself refuses a row without an
 * account, without the words he ticked, without his 18+ tick, a bad email, an unknown addiction; one open application
 * per account; a ceiling on new rows per hour; and the rows go with the account.
 * Runs on the TEST backend only. The ceiling test plants rows inside a transaction that is always rolled back.
 */
import { describe, test, expect, vi, afterAll } from "vitest"
import { createClient } from "@supabase/supabase-js"
import type { Client } from "pg"
import { getClient } from "../setup"
import { admin, newUser, stackEnv } from "@/tests/db/harness"
import { COACH_QUIT_CHOICES, COACH_WORDING, COACH_WORDING_ID } from "@/src/quit/coachApply"

vi.mock("@/src/db/supabase", async (importOriginal) => (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal()))

const unique = () => `coach-${Math.random().toString(36).slice(2, 10)}@example.com`
/** A real account for each row: the table takes rows of accounts only, one open application each. */
const account = async () => (await newUser("coach-applicant")).id
const row = async (over: Record<string, unknown> = {}) => ({
  user_id: await account(),
  name: "Test Man",
  email: unique(),
  is_adult: true,
  quitting: "nicotine",
  why: "I keep saying tomorrow.",
  consent_wording_id: COACH_WORDING_ID,
  consent_wording: COACH_WORDING,
  ...over,
})

/** Every row this file commits goes again at the end: the table takes only 30 new ones an hour, so leftovers would starve the next run. */
afterAll(async () => {
  const db = await getClient()
  try {
    await db.query(`DELETE FROM public.coaching_applications WHERE email LIKE 'coach-%@example.com'`)
  } finally {
    await db.end()
  }
})

async function inRolledBack(run: (db: Client) => Promise<void>): Promise<void> {
  const db = await getClient()
  try {
    await db.query("BEGIN")
    await run(db)
  } finally {
    await db.query("ROLLBACK").catch(() => {})
    await db.end()
  }
}

describe("who can reach the table", () => {
  test("a signed-out browser can neither write a row nor read one", async () => {
    const env = stackEnv()
    const anon = createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false } })
    const mine = await row()
    const insert = await anon.from("coaching_applications").insert(mine)
    expect(insert.error, "no insert for anon").not.toBeNull()
    const read = await anon.from("coaching_applications").select("id").limit(1)
    expect(read.error, "no read for anon").not.toBeNull()
    const { data } = await admin().from("coaching_applications").select("id").eq("email", mine.email)
    expect(data).toEqual([])
  })

  test("a signed-in browser can neither write a row nor read one", async () => {
    const me = await newUser("coach-applicant")
    const mine = await row({ user_id: me.id })
    expect((await me.client.from("coaching_applications").insert(mine)).error).not.toBeNull()
    expect((await me.client.from("coaching_applications").select("id").limit(1)).error).not.toBeNull()
    const { data } = await admin().from("coaching_applications").select("id").eq("email", mine.email)
    expect(data).toEqual([])
  })

  test("the server (service role) can write and read", async () => {
    const mine = await row()
    expect((await admin().from("coaching_applications").insert(mine)).error).toBeNull()
    const { data } = await admin().from("coaching_applications").select("name, status").eq("email", mine.email)
    expect(data).toEqual([{ name: "Test Man", status: "new" }])
  })
})

describe("what the table refuses", () => {
  const refused = async (over: Record<string, unknown>) => (await admin().from("coaching_applications").insert(await row(over))).error

  test("a row without an account, or for an account that does not exist", async () => {
    expect(await refused({ user_id: null })).not.toBeNull()
    expect(await refused({ user_id: "00000000-0000-4000-8000-000000000000" })).not.toBeNull()
  })

  test("a row without his 18+ tick", async () => {
    expect(await refused({ is_adult: false })).not.toBeNull()
    expect(await refused({ is_adult: null })).not.toBeNull()
  })

  test("a row without the words he ticked", async () => {
    expect(await refused({ consent_wording_id: null })).not.toBeNull()
    expect(await refused({ consent_wording: null })).not.toBeNull()
    expect(await refused({ consent_wording: "yes" }), "a made-up one-word yes").not.toBeNull()
  })

  test("an email that is not one", async () => {
    expect(await refused({ email: "not-an-email" })).not.toBeNull()
    expect(await refused({ email: "a b@example.com" })).not.toBeNull()
  })

  test("an empty name or an empty why", async () => {
    expect(await refused({ name: "   " })).not.toBeNull()
    expect(await refused({ why: "" })).not.toBeNull()
  })

  test("an addiction the quit page does not have", async () => {
    expect(await refused({ quitting: "chocolate" })).not.toBeNull()
  })

  test("every addiction the quit page offers is accepted (the page's list and the table's list match)", async () => {
    for (const quitting of COACH_QUIT_CHOICES) {
      expect(await refused({ quitting }), quitting).toBeNull()
    }
  })

  test("a second open application from the same account", async () => {
    const user_id = await account()
    expect(await refused({ user_id })).toBeNull()
    expect((await refused({ user_id }))?.code).toBe("23505")
  })

  test("a new application once the first was dealt with", async () => {
    const user_id = await account()
    expect(await refused({ user_id })).toBeNull()
    await admin().from("coaching_applications").update({ status: "declined" }).eq("user_id", user_id)
    expect(await refused({ user_id })).toBeNull()
  })
})

describe("the account", () => {
  test("deleting the account deletes its application", async () => {
    const mine = await row()
    expect((await admin().from("coaching_applications").insert(mine)).error).toBeNull()
    expect((await admin().auth.admin.deleteUser(mine.user_id)).error).toBeNull()
    const { data } = await admin().from("coaching_applications").select("id").eq("email", mine.email)
    expect(data).toEqual([])
  })
})

describe("the repo", () => {
  test("saves one under the account's email, and says 'duplicate' for the same account, never an error", async () => {
    const { addCoachingApplication, listCoachingApplications } = await import("@/src/db/coachingApplicationsRepo")
    const who = { userId: await account(), email: unique() }
    const app = { name: "Repo Man", quitting: "weed", why: "Because." }
    expect(await addCoachingApplication(who, app)).toBe("saved")
    expect(await addCoachingApplication(who, app)).toBe("duplicate")
    const stored = (await listCoachingApplications(200)).filter((a) => a.email === who.email)
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({ name: "Repo Man", quitting: "weed", consent_wording_id: COACH_WORDING_ID })
  })
})

describe("the ceiling", () => {
  /** Rows made in the last hour, so the test plants only what is missing. */
  const lastHour = async (db: Client) =>
    (await db.query(`SELECT count(*)::int AS n FROM public.coaching_applications WHERE created_at > now() - interval '1 hour'`)).rows[0].n as number

  /** Planted rows share one account, so they are 'called' (only one open application per account). */
  const plant = (db: Client, user: string, n: number) =>
    db.query(
      `INSERT INTO public.coaching_applications (user_id, name, email, quitting, why, is_adult, status, consent_wording_id, consent_wording)
       SELECT $4, 'planted', 'planted-' || g || '-' || md5(random()::text) || '@example.com', 'nicotine', 'planted', true, 'called', $2, $3
         FROM generate_series(1, $1::int) AS g`,
      [n, COACH_WORDING_ID, COACH_WORDING, user],
    )

  test("30 new applications in an hour is the most it takes, and the 31st is refused with 54000", async () => {
    const user = await account()
    await inRolledBack(async (db) => {
      await plant(db, user, Math.max(0, 30 - (await lastHour(db))))
      await db.query("SAVEPOINT one_more")
      const err = await db
        .query(
          `INSERT INTO public.coaching_applications (user_id, name, email, quitting, why, is_adult, consent_wording_id, consent_wording)
           VALUES ($4, 'one more', $1, 'nicotine', 'x', true, $2, $3)`,
          [unique(), COACH_WORDING_ID, COACH_WORDING, await account()],
        )
        .then(() => null)
        .catch((e: { code?: string }) => e)
      expect(err?.code).toBe("54000")
    })
  })
})

describe("kept how long (the nightly job)", () => {
  test("a row not taken up goes after 90 days, an accepted one after a year", async () => {
    const user = await account()
    await inRolledBack(async (db) => {
      const plant = (status: string, days: number) =>
        db.query(
          `INSERT INTO public.coaching_applications (user_id, name, email, quitting, why, is_adult, status, consent_wording_id, consent_wording, created_at)
           VALUES ($1, $2, $3, 'nicotine', 'x', true, $2, $4, $5, now() - make_interval(days => $6::int))`,
          [user, status, `${status}-${days}-${unique()}`, COACH_WORDING_ID, COACH_WORDING, days],
        )
      await plant("declined", 89)
      await plant("declined", 91)
      await plant("accepted", 364)
      await plant("accepted", 366)
      const job = await db.query(`SELECT command FROM cron.job WHERE jobname = 'coaching-applications-forget-old'`)
      expect(job.rows).toHaveLength(1)
      await db.query(job.rows[0].command as string)
      const left = await db.query(`SELECT email FROM public.coaching_applications WHERE user_id = $1 ORDER BY email`, [user])
      expect(left.rows.map((r) => (r.email as string).split("-").slice(0, 2).join("-"))).toEqual(["accepted-364", "declined-89"])
    })
  })
})
