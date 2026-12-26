/**
 * EVERY TABLE IS FENCED, AND EVERY FENCE IS DRAWN AROUND ITS OWNER — READ FROM
 * THE CATALOG OF PRODUCTION'S OWN SCHEMA.
 *
 * The old test schema was a hand-written copy with 24 policies on 52 tables;
 * production has 320 on 84, and 29 tables had never been checked by anything.
 * This reads every table and every policy the test backend was built with
 * (tests/db/baseline.sql plus newer migrations), so a table added tomorrow is
 * covered the day it exists, with nobody editing a list.
 *
 * Three rules:
 *   1. row security is on for every public table — no exceptions;
 *   2. every policy ties a row to the signed-in person (it compares `user_id`,
 *      `id` or `owner_id` with `auth.uid()`), or is on SHARED_READS with a
 *      reason;
 *   3. a table with no policy at all (clients refused outright; only server
 *      code with the service role touches it) is on SERVER_ONLY with a reason.
 * Both lists may only shrink, and a stale entry fails.
 */

import { describe, test, expect } from "vitest"
import type { Client } from "pg"
import { getClient } from "../setup"

/** Policies that deliberately let more than the owner read. `table:command` → why. */
const SHARED_READS: Record<string, string> = {
  "core_values:SELECT": "the values catalogue everyone picks from; holds no one's data",
  "values:SELECT": "the same catalogue, read by listValues",
}

/** Tables with no client policy at all: only the service role writes or reads them. */
const SERVER_ONLY: Record<string, string> = {
  beta_invites: "invite codes; claimed only through the claim_beta_slot function",
  deleted_accounts:
    "ids of deleted accounts and when, kept so a restored backup copy can be cleaned again; written by a trigger, read only by the service role (20261218110000_deleted_accounts.sql)",
  embeddings:
    "the research corpus behind Ask Coach; read only by src/db/embeddingsRepo.ts with the service role (20261218130000_crash_ceiling_and_server_only_corpus.sql)",
  embeddings_test: "pipeline scratch table for embedding experiments",
  error_reports: "crash reports, written by the server's error route",
  push_devices:
    "notification addresses the server POSTs to; a client-written row would let anyone make the server call any URL (20261030120000_thought_frequencies.sql, created with Thoughts, kept by 20261106 thoughts_out)",
  quit_answers:
    "Tools for quitting answers, saved only while the account's yes stands: written by the save_quit_answers function, which checks it (20261218100000_save_with_consent.sql)",
  consents:
    "every yes and when it was taken back; a client-written row would let anyone record a yes for someone (20261218100000_save_with_consent.sql)",
  consent_wordings: "the exact words a yes is given to; written only by migrations (20261218100000_save_with_consent.sql)",
  user_storage:
    "each person's counted bytes against the storage allowance, kept by the count_user_storage trigger (20261219100000_storage_allowance_and_earned_numbers.sql)",
  user_storage_tables:
    "which tables count against the storage allowance and how to find each row's owner, for the nightly recount (20261219100000_storage_allowance_and_earned_numbers.sql)",
  waitlist_emails: "sign-ups for the waitlist, written by the server",
  coaching_applications:
    "free-call applications from Talk to a coach (an email and what he quits): written by /api/quit/coach and read by /api/admin/coaching, both with the service role (20261224120000_coaching_applications.sql)",
  coaching_calls:
    "booked coaching calls: the server decides which time and how many, so a client-written row would book for free or over someone else (20261227100000_coaching_calls.sql)",
  coaching_settings: "the coach's video link, given only to someone with a booked call (20261227100000_coaching_calls.sql)",
  coaching_weekly_off: "hours the coach is never free, written on /admin/coaching/calendar with the service role (20261227100000_coaching_calls.sql)",
  coaching_day_hours: "one date's hours that differ from his week, written on /admin/coaching/calendar with the service role (20261227100000_coaching_calls.sql)",
  coaching_payments:
    "who paid for coaching, written only from Stripe's own answer with the service role; a client-written row would let anyone mark himself paid (20261225180000_coaching_payments.sql)",
  instagram_replies:
    "which Instagram comments asked for the quit tools and were answered (ids only): written and read by the minute clock with the service role (20261228120000_instagram_quit_reply.sql)",
  instagram_bot:
    "the Instagram bot's memory with the account's key: written and read by the minute clock with the service role (20261228120000_instagram_quit_reply.sql)",
  feedback:
    "notes sent from the feedback flag (words, an optional email): written by /api/feedback and read by /admin/feedback, both with the service role (20261225120000_feedback.sql)",
  welcome_emails:
    "who has had the welcome email: written by the minute clock (src/email/welcomeService.ts) with the service role; a client-written row could stop or repeat it (20261228150000_welcome_emails.sql)",
  site_visits:
    "the anonymous visitor count: written by /api/visits through site_visit_add, read by the owner's dashboard, both with the service role (20261222160000_site_visits.sql)",
  site_daily_visits: "daily totals of visits past 30 days, written by the nightly site_visits_roll_up (20261222160000_site_visits.sql)",
  site_daily_screens: "daily totals per screen of visits past 30 days, written by the nightly site_visits_roll_up (20261222160000_site_visits.sql)",
}

const OWNER_SHAPED =
  /(\(\s*)*(SELECT\s+)?auth\.uid\(\)(\s+AS\s+uid)?(\s*\))*\s*=\s*(\(\s*)*\w*\.?(user_id|id|owner_id)\b|\b(user_id|id|owner_id)\s*=\s*(\(\s*)*(SELECT\s+)?auth\.uid\(\)/i

async function withClient<T>(run: (db: Client) => Promise<T>): Promise<T> {
  const db = await getClient()
  try {
    return await run(db)
  } finally {
    await db.end()
  }
}

async function tables(db: Client): Promise<{ name: string; rls: boolean }[]> {
  const { rows } = await db.query(
    `SELECT relname AS name, relrowsecurity AS rls
       FROM pg_class
      WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p')
      ORDER BY 1`
  )
  return rows as { name: string; rls: boolean }[]
}

async function policies(db: Client): Promise<{ table: string; cmd: string; name: string; expr: string }[]> {
  const { rows } = await db.query(
    `SELECT tablename AS table, cmd, policyname AS name,
            coalesce(qual, '') || ' ' || coalesce(with_check, '') AS expr
       FROM pg_policies
      WHERE schemaname = 'public'`
  )
  return rows as { table: string; cmd: string; name: string; expr: string }[]
}

/** Every rule broken, as readable lines. */
async function violations(db: Client): Promise<string[]> {
  const all = await tables(db)
  const pols = await policies(db)
  const out: string[] = []
  for (const t of all) if (!t.rls) out.push(`${t.name}: row security is off`)
  for (const p of pols) {
    if (OWNER_SHAPED.test(p.expr) || `${p.table}:${p.cmd}` in SHARED_READS) continue
    out.push(`${p.table}:${p.cmd} "${p.name}" is not tied to its owner: ${p.expr.trim().slice(0, 120)}`)
  }
  for (const t of all) {
    if (!pols.some((p) => p.table === t.name) && !(t.name in SERVER_ONLY)) {
      out.push(`${t.name}: no policy at all — name it in SERVER_ONLY with a reason, or give it one`)
    }
  }
  return out
}

describe("row security across every public table", () => {
  test("is on everywhere, and every policy is owner-shaped or named with a reason", async () => {
    await withClient(async (db) => {
      const all = await tables(db)
      const pols = await policies(db)
      // the scan saw the schema at all, before its empty answer means anything
      expect(all.length, "public tables").toBeGreaterThan(80)
      expect(pols.length, "policies").toBeGreaterThan(300)

      expect(await violations(db)).toEqual([])
    })
  })

  test("names nothing that is no longer true", async () => {
    await withClient(async (db) => {
      const pols = await policies(db)
      const all = await tables(db)
      const staleShared = Object.keys(SHARED_READS).filter(
        (k) => !pols.some((p) => `${p.table}:${p.cmd}` === k && !OWNER_SHAPED.test(p.expr))
      )
      const staleServer = Object.keys(SERVER_ONLY).filter(
        (t) => !all.some((x) => x.name === t) || pols.some((p) => p.table === t)
      )
      expect([...staleShared, ...staleServer]).toEqual([])
    })
  })

  /**
   * THE GUARD PROVES ITSELF: each kind of hole, planted inside a transaction
   * that is always rolled back, so nothing outside this connection ever sees it.
   */
  test("a policy open to every signed-in person, and a table left unfenced, are both caught", async () => {
    await withClient(async (db) => {
      await db.query("BEGIN")
      try {
        await db.query(
          `CREATE POLICY planted_open ON public.life_plan_days FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL)`
        )
        await db.query("ALTER TABLE public.sessions DISABLE ROW LEVEL SECURITY")
        const found = await violations(db)
        expect(found.some((v) => v.startsWith('life_plan_days:SELECT "planted_open"'))).toBe(true)
        expect(found).toContain("sessions: row security is off")
      } finally {
        await db.query("ROLLBACK")
      }
    })
  })
})
