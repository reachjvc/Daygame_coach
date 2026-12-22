/**
 * THE VISITOR COUNT'S TABLE (20261222160000_site_visits.sql), through the repo the route uses.
 *
 * What matters: a visit's batches add up into one row; no browser can read or write it; the database itself refuses a
 * step log that holds words. Runs on the TEST backend only. Visit ids are random per run; rows are removed at the end.
 */
import { randomUUID } from "node:crypto"

import { createClient } from "@supabase/supabase-js"
import { afterAll, describe, expect, test, vi } from "vitest"

import { admin, stackEnv } from "@/tests/db/harness"
import { addVisitSteps, readVisitsSince } from "@/src/db/siteVisitsRepo"
import { parseVisitBatch } from "@/src/visits/events"

import { getClient } from "../setup"

vi.mock("@/src/db/supabase", async (importOriginal) => (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal()))

const made: string[] = []
const batch = (id: string, steps: unknown[]) => parseVisitBatch({ id, kind: "quit", addiction: "nicotine", steps })!

afterAll(async () => {
  const db = await getClient()
  try {
    await db.query("DELETE FROM public.site_visits WHERE id = ANY($1::uuid[])", [made])
  } finally {
    await db.end()
  }
})

describe("the visitor count", () => {
  test("two batches of one visit become one row with every step", async () => {
    const id = randomUUID()
    made.push(id)
    await addVisitSteps(batch(id, [[0, "s", "", "pick", ""]]), { device: "phone", country: "DK" })
    await addVisitSteps(batch(id, [[4000, "s", "", "how", ""]]), { device: "phone", country: "DK" })
    const rows = (await readVisitsSince(new Date(Date.now() - 2 * 3_600_000).toISOString())).filter((r) => r.id === id)
    expect(rows.map((r) => r.steps)).toEqual(["0|s||pick|\n4000|s||how|\n"])
  })

  test("a signed-out browser can neither read nor write it", async () => {
    const env = stackEnv()
    const anon = createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false } })
    expect((await anon.from("site_visits").select("id").limit(1)).error).not.toBeNull()
    expect((await anon.rpc("site_visit_add", { p_id: randomUUID(), p_kind: "quit", p_src: null, p_ref: null, p_device: null, p_country: null, p_addiction: null, p_steps: "0|s||pick|\n" })).error).not.toBeNull()
  })

  test("the database refuses a step log that holds words (site_visits_steps_check)", async () => {
    const { error } = await admin().rpc("site_visit_add", {
      p_id: randomUUID(), p_kind: "quit", p_src: null, p_ref: null, p_device: null, p_country: null, p_addiction: null,
      p_steps: "0|s||I smoke when stressed|\n",
    })
    expect(error?.message).toContain("site_visits_steps_check")
  })
})
