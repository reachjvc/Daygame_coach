/**
 * NO CLIENT MAY CALL A FUNCTION THAT RUNS WITH THE OWNER'S RIGHTS, UNLESS NAMED
 * HERE WITH A REASON — READ FROM THE CATALOG.
 *
 * A SECURITY DEFINER function skips row security: it runs as its owner. One a
 * client may call is a door around every policy, so each must check the caller
 * itself (`auth.uid()`), and be listed below saying so. All the others are for
 * the server (service role) or the database's own clock only.
 *
 * Until 20261218130000_crash_ceiling_and_server_only_corpus.sql anybody could
 * call `prune_error_reports()`. This asks, so a new function that forgets its
 * `revoke ... from public, anon, authenticated` fails here.
 *
 * Trigger functions are left out: no client can call one directly.
 */

import { describe, test, expect } from "vitest"
import type { Client } from "pg"
import { getClient } from "../setup"

/** `role: function` → why the client may call it. */
const CLIENT_CALLABLE: Record<string, string> = {
  "authenticated: claim_beta_slot":
    "refuses a caller without auth.uid() and only ever writes the caller's own beta_testers row",
}

async function withClient<T>(run: (db: Client) => Promise<T>): Promise<T> {
  const db = await getClient()
  try {
    return await run(db)
  } finally {
    await db.end()
  }
}

/** Every owner-rights function in public a client role may call, as `role: function`. */
async function clientCallable(db: Client): Promise<string[]> {
  const { rows } = await db.query(
    `SELECT DISTINCT r.role || ': ' || p.proname AS grant
       FROM pg_proc p, unnest($1::text[]) AS r(role)
      WHERE p.pronamespace = 'public'::regnamespace
        AND p.prosecdef
        AND p.prorettype <> 'trigger'::regtype
        AND has_function_privilege(r.role, p.oid, 'EXECUTE')
      ORDER BY 1`,
    [["anon", "authenticated"]]
  )
  return rows.map((r) => r.grant as string)
}

describe("owner-rights functions a client may call", () => {
  test("are only the ones named with a reason", async () => {
    await withClient(async (db) => {
      const { rows } = await db.query(
        `SELECT count(*)::int AS n FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND prosecdef`
      )
      // The scan saw the functions at all, before its answer means anything.
      expect(rows[0].n, "owner-rights functions in public — the catalog query found too few").toBeGreaterThan(5)

      const unnamed = (await clientCallable(db)).filter((g) => !(g in CLIENT_CALLABLE))
      expect(unnamed, "revoke execute from public, anon, authenticated — or name it here with a reason").toEqual([])
    })
  })

  test("names nothing that is no longer true", async () => {
    await withClient(async (db) => {
      const callable = await clientCallable(db)
      expect(Object.keys(CLIENT_CALLABLE).filter((g) => !callable.includes(g))).toEqual([])
    })
  })

  /**
   * THE GUARD PROVES ITSELF: the grant this file exists to catch, planted and
   * seen, inside a transaction that is always rolled back.
   */
  test("a planted grant on the crash clean-up is caught", async () => {
    await withClient(async (db) => {
      await db.query("BEGIN")
      try {
        await db.query("GRANT EXECUTE ON FUNCTION public.prune_error_reports() TO anon")
        expect(await clientCallable(db)).toContain("anon: prune_error_reports")
      } finally {
        await db.query("ROLLBACK")
      }
    })
  })
})
