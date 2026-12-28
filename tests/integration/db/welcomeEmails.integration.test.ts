/**
 * WHO GETS THE WELCOME EMAIL (20261228150000_welcome_emails.sql), on the real schema.
 *
 * The SQL tests run inside one transaction that is rolled back, so claiming never touches the accounts other test files
 * make at the same moment, and time is moved by editing the test's own rows. The repo test saves for real: its account
 * is dated as the longest waiting, so a claim of one takes that one.
 */
import { randomUUID } from "node:crypto"
import { createClient } from "@supabase/supabase-js"
import { describe, expect, test, vi } from "vitest"
import type { Client } from "pg"
import { getClient } from "../setup"
import { asOwner, newUser, stackEnv } from "@/tests/db/harness"
import { claimWelcomeEmails, markWelcomeEmailSent } from "@/src/db/welcomeEmailRepo"

vi.mock("@/src/db/supabase", async (importOriginal) => (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal()))

const ALL = 100_000

async function rolledBack(run: (db: Client) => Promise<void>): Promise<void> {
  const db = await getClient()
  try {
    await db.query("BEGIN")
    await run(db)
  } finally {
    await db.query("ROLLBACK")
    await db.end()
  }
}

/** An account made inside the transaction. `confirmed` is an SQL time, or null for not confirmed. */
async function account(db: Client, confirmed: string | null, email = `${randomUUID()}@welcome.test`): Promise<string> {
  const id = randomUUID()
  await db.query(
    `insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at)
     values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $2, ${confirmed ?? "null"})`,
    [id, email]
  )
  return id
}

const claims = async (db: Client, id: string) =>
  (await db.query(`select email from public.welcome_emails_claim($1) where user_id = $2`, [ALL, id])).rows.length === 1
const isDue = async (db: Client, id: string) =>
  (await db.query(`select 1 from public.welcome_emails_due($1) where user_id = $2`, [ALL, id])).rows.length === 1

describe("the welcome email's list", () => {
  test("a new account is taken once it is confirmed, not before", () =>
    rolledBack(async (db) => {
      const id = await account(db, null)
      expect(await isDue(db, id)).toBe(false)
      await db.query(`update auth.users set email_confirmed_at = now() where id = $1`, [id])
      expect(await claims(db, id)).toBe(true)
    }))

  test("a person just taken is not taken again at once, but is again when the next try is due", () =>
    rolledBack(async (db) => {
      const id = await account(db, "now()")
      expect(await claims(db, id)).toBe(true)
      expect(await claims(db, id)).toBe(false)
      await db.query(`update public.welcome_emails set next_try_at = now() - interval '1 second' where user_id = $1`, [id])
      expect(await claims(db, id)).toBe(true)
      expect((await db.query(`select tries from public.welcome_emails where user_id = $1`, [id])).rows[0].tries).toBe(2)
    }))

  test("tries are never more than an hour apart", () =>
    rolledBack(async (db) => {
      const id = await account(db, "now()")
      await db.query(`insert into public.welcome_emails (user_id, tries, next_try_at) values ($1, 500, now())`, [id])
      expect(await claims(db, id)).toBe(true)
      const { rows } = await db.query(`select next_try_at = now() + interval '1 hour' as hour from public.welcome_emails where user_id = $1`, [id])
      expect(rows[0].hour).toBe(true)
    }))

  test("sent and skipped accounts are never due", () =>
    rolledBack(async (db) => {
      const sent = await account(db, "now()")
      const skipped = await account(db, "now()")
      await db.query(`insert into public.welcome_emails (user_id, sent_at) values ($1, now())`, [sent])
      await db.query(`insert into public.welcome_emails (user_id, skipped) values ($1, true)`, [skipped])
      expect([await isDue(db, sent), await isDue(db, skipped)]).toEqual([false, false])
    }))

  test("a hidden copy-space account is left out", () =>
    rolledBack(async (db) => {
      expect(await isDue(db, await account(db, "now()", `plan-sandbox-${randomUUID()}@sandbox.invalid`))).toBe(false)
    }))

  test("the alarm rings for a person who has waited over two hours, and stops when it is sent", () =>
    rolledBack(async (db) => {
      const late = async () => (await db.query(`select public.welcome_emails_late() as late`)).rows[0].late
      // Everyone the shared test database already holds is out of the picture, inside this transaction only.
      await db.query(`insert into public.welcome_emails (user_id, skipped) select id, true from auth.users on conflict (user_id) do update set skipped = true, sent_at = null`)
      const id = await account(db, "now() - interval '1 hour'")
      expect(await late()).toBe(false)
      await db.query(`update auth.users set email_confirmed_at = now() - interval '3 hours' where id = $1`, [id])
      expect(await late()).toBe(true)
      await db.query(`insert into public.welcome_emails (user_id, sent_at) values ($1, now())`, [id])
      expect(await late()).toBe(false)
    }))

  test("the server takes the longest waiting account with its address, and one marked as sent is not due again", async () => {
    const me = await newUser("welcome-repo")
    await asOwner((q) => q(`update auth.users set email_confirmed_at = now() - interval '29 days 23 hours' where id = $1`, [me.id]))
    expect(await claimWelcomeEmails(1)).toEqual([{ user_id: me.id, email: me.email }])
    await markWelcomeEmailSent(me.id, new Date("2026-12-28T12:00:00Z"))
    const [row] = await asOwner((q) => q(`update public.welcome_emails set next_try_at = now() where user_id = $1 returning sent_at`, [me.id]))
    expect(row!.sent_at).toEqual(new Date("2026-12-28T12:00:00Z"))
    const due = await asOwner((q) => q(`select 1 from public.welcome_emails_due(100000) where user_id = $1`, [me.id]))
    expect(due).toEqual([])
  })

  test("no browser, signed out or in, may read the list or take from it", async () => {
    const env = stackEnv()
    const anon = createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false } })
    const me = await newUser("welcome")
    for (const client of [anon, me.client]) {
      expect((await client.from("welcome_emails").select("user_id").limit(1)).error?.code).toBe("42501")
      expect((await client.rpc("welcome_emails_claim", { p_limit: 1 })).error?.code).toBe("42501")
    }
  })
})
