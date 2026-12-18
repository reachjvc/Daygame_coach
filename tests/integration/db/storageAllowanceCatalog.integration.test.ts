/**
 * EVERY TABLE A PERSON MAY WRITE TO COUNTS AGAINST THEIR STORAGE ALLOWANCE —
 * READ FROM THE CATALOG.
 *
 * A table with a row-security rule that lets people insert or update, but
 * without the `zz_count_user_storage` trigger, is a way around the allowance
 * (20261219100000_storage_allowance_and_earned_numbers.sql). A new such table
 * calls `public.attach_storage_count('<table>', 'user_id')` in its migration.
 */
import { describe, test, expect } from "vitest"
import type { Client } from "pg"
import { getClient } from "../setup"

async function withClient<T>(run: (db: Client) => Promise<T>): Promise<T> {
  const db = await getClient()
  try {
    return await run(db)
  } finally {
    await db.end()
  }
}

/** Tables people may write to (by their policies) that are not counted. */
async function uncounted(db: Client): Promise<string[]> {
  const { rows } = await db.query(
    `SELECT DISTINCT p.tablename AS name
       FROM pg_policies p
       JOIN pg_class c ON c.relname = p.tablename AND c.relnamespace = 'public'::regnamespace
      WHERE p.schemaname = 'public'
        AND p.cmd IN ('INSERT', 'UPDATE', 'ALL')
        AND p.roles && ARRAY['public', 'authenticated', 'anon']::name[]
        AND (
          NOT EXISTS (
            SELECT 1 FROM pg_trigger t
             WHERE t.tgrelid = c.oid
               AND t.tgname = 'zz_count_user_storage'
               AND NOT t.tgisinternal)
          OR NOT EXISTS (SELECT 1 FROM public.user_storage_tables s WHERE s.table_name = p.tablename))
      ORDER BY 1`
  )
  return rows.map((r) => r.name as string)
}

describe("tables people write to", () => {
  test("all count against the storage allowance", async () => {
    await withClient(async (db) => {
      const { rows } = await db.query("SELECT count(*)::int AS n FROM public.user_storage_tables")
      expect(rows[0].n, "user_storage_tables — the catalog found too few counted tables").toBeGreaterThan(50)
      expect(await uncounted(db), "call public.attach_storage_count in the table's migration").toEqual([])
    })
  })

  /** THE GUARD PROVES ITSELF: a planted writable table without the count is seen. */
  test("a planted writable table without the count is caught", async () => {
    await withClient(async (db) => {
      await db.query("BEGIN")
      try {
        await db.query("CREATE TABLE public.zz_planted (id uuid PRIMARY KEY, user_id uuid)")
        await db.query("ALTER TABLE public.zz_planted ENABLE ROW LEVEL SECURITY")
        await db.query("CREATE POLICY planted ON public.zz_planted FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid())")
        expect(await uncounted(db)).toContain("zz_planted")
      } finally {
        await db.query("ROLLBACK")
      }
    })
  })
})
