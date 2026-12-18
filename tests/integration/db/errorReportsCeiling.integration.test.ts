/**
 * THE CRASH TABLE HAS A CEILING: 200 NEW FAULTS AN HOUR, 5,000 KEPT.
 *
 * `/api/errors` is the one write anybody can make, signed out, so the table
 * itself refuses a new fault past either number (the `error_reports_ceiling`
 * trigger, 20261218130000_crash_ceiling_and_server_only_corpus.sql), and a
 * Free-plan database cannot be filled through it. A repeat of a known fault is
 * an update of its counter and is never refused.
 *
 * Each test fills the table up to its ceiling inside a transaction that is
 * always rolled back, so no other test or session ever sees the planted rows.
 * It plants only the room left, counted first, because other runs may have
 * committed real reports in the shared test database.
 */

import { describe, test, expect } from "vitest"
import type { Client } from "pg"
import { getClient } from "../setup"

/** Runs `run` inside a transaction that is always rolled back. */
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

async function count(db: Client, where: string): Promise<number> {
  const { rows } = await db.query(`SELECT count(*)::int AS n FROM public.error_reports WHERE ${where}`)
  return rows[0].n as number
}

/** Plants `n` new faults first seen `age` ago, each through the trigger. */
async function plant(db: Client, n: number, prefix: string, age: string): Promise<void> {
  if (n <= 0) return
  await db.query(
    `INSERT INTO public.error_reports (fingerprint, message, release, first_seen_at, last_seen_at)
     SELECT $1 || g, 'planted by the ceiling test', 'ceiling-test', now() - $3::interval, now() - $3::interval
       FROM generate_series(1, $2::int) AS g`,
    [prefix, n, age]
  )
}

/** The error one more new fault gets, or null when it is kept. */
async function oneMore(db: Client, fingerprint: string, age: string): Promise<{ code?: string; message: string } | null> {
  await db.query("SAVEPOINT one_more")
  try {
    await db.query(
      `INSERT INTO public.error_reports (fingerprint, message, release, first_seen_at, last_seen_at)
       VALUES ($1, 'one more', 'ceiling-test', now() - $2::interval, now() - $2::interval)`,
      [fingerprint, age]
    )
    return null
  } catch (e) {
    return e as { code?: string; message: string }
  } finally {
    await db.query("ROLLBACK TO SAVEPOINT one_more")
  }
}

const RECENT = "first_seen_at > now() - interval '1 hour'"

describe("the crash table's ceiling", () => {
  test("refuses a new fault once 200 were first seen in the last hour (SQLSTATE 54000)", async () => {
    await inRolledBack(async (db) => {
      const room = 200 - (await count(db, RECENT))
      expect(room, "the shared test table already holds 200 recent faults").toBeGreaterThan(0)
      expect(await count(db, "true"), "the shared test table is near 5,000 rows").toBeLessThan(4500)

      await plant(db, room, "ceiling-hour-", "0 seconds")
      const refused = await oneMore(db, "ceiling-hour-extra", "0 seconds")
      expect(refused?.code).toBe("54000")
      expect(refused?.message).toMatch(/last hour/)
    })
  })

  test("still counts a repeat of a known fault once the hour is full", async () => {
    await inRolledBack(async (db) => {
      await plant(db, 200 - (await count(db, RECENT)), "ceiling-repeat-", "0 seconds")
      const bumped = await db.query(
        `UPDATE public.error_reports SET seen_count = seen_count + 1
          WHERE fingerprint = 'ceiling-repeat-1' AND release = 'ceiling-test'`
      )
      expect(bumped.rowCount).toBe(1)
    })
  })

  test("refuses a new fault once 5,000 are kept, however old (SQLSTATE 54000)", async () => {
    await inRolledBack(async (db) => {
      // Planted two hours back, so the hourly rule stays out of it.
      await plant(db, 5000 - (await count(db, "true")), "ceiling-total-", "2 hours")
      const refused = await oneMore(db, "ceiling-total-extra", "2 hours")
      expect(refused?.code).toBe("54000")
      expect(refused?.message).toMatch(/5,000 kept/)
    })
  })
})
