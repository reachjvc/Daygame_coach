/**
 * EACH PERSON HAS A STORAGE ALLOWANCE, AND THE DATABASE ITSELF KEEPS IT.
 *
 * Row security says whose rows a person may write, not how much. Every table a
 * signed-in person may write to counts each row's size against its owner in
 * `user_storage` (20261219100000_storage_allowance_and_earned_numbers.sql), and
 * a write from a signed-in browser that would take the owner past
 * `user_storage_allowance()` is refused with SQLSTATE 54000. Deleting always
 * works, and the server key is never refused.
 *
 * Each test brings its own person close to the allowance by setting their
 * count, so no test has to write 10 MB.
 */
import { describe, test, expect } from "vitest"
import { randomUUID } from "node:crypto"
import { admin, newUser, type TestUser } from "@/tests/db/harness"
import { getClient } from "../setup"

async function sql<T = Record<string, unknown>>(text: string, values: unknown[] = []): Promise<T[]> {
  const db = await getClient()
  try {
    return (await db.query(text, values)).rows as T[]
  } finally {
    await db.end()
  }
}

async function counted(userId: string): Promise<number> {
  const rows = await sql<{ bytes: string }>("SELECT bytes FROM public.user_storage WHERE user_id = $1", [userId])
  return rows.length ? Number(rows[0].bytes) : 0
}

/** One mark written by the person's own browser session. */
function mark(user: TestUser, id = randomUUID()) {
  return user.client.from("procrastination_marks").insert({ id, user_id: user.id, reason: "phone" })
}

/** Sets the person's count to `left` bytes short of the allowance. */
async function nearlyFull(userId: string, left: number): Promise<void> {
  await sql(
    `INSERT INTO public.user_storage (user_id, bytes) VALUES ($1, public.user_storage_allowance() - $2)
     ON CONFLICT (user_id) DO UPDATE SET bytes = excluded.bytes`,
    [userId, left]
  )
}

describe("the storage allowance", () => {
  test("a person's own write is counted against them", async () => {
    const me = await newUser("storage-counted")
    expect((await mark(me)).error).toBeNull()
    expect(await counted(me.id)).toBeGreaterThan(0)
  })

  test("a write that takes a person past the allowance is refused with 54000, and leaves no row", async () => {
    const me = await newUser("storage-full")
    await nearlyFull(me.id, 10)
    const id = randomUUID()
    const { error } = await mark(me, id)
    expect(error?.code).toBe("54000")
    const { data } = await admin().from("procrastination_marks").select("id").eq("id", id)
    expect(data).toEqual([])
  })

  test("a full account can still delete, and the delete lowers its count", async () => {
    const me = await newUser("storage-delete")
    const id = randomUUID()
    expect((await mark(me, id)).error).toBeNull()
    await nearlyFull(me.id, 0)
    const before = await counted(me.id)
    const { error } = await me.client.from("procrastination_marks").delete().eq("id", id)
    expect(error).toBeNull()
    expect(await counted(me.id)).toBeLessThan(before)
  })

  test("the server key is counted but never refused", async () => {
    const me = await newUser("storage-server")
    await nearlyFull(me.id, 0)
    const { error } = await admin()
      .from("procrastination_marks")
      .insert({ id: randomUUID(), user_id: me.id, reason: "phone" })
    expect(error).toBeNull()
  })

  test("the nightly recount matches the rows' real size", async () => {
    const me = await newUser("storage-recount")
    expect((await mark(me)).error).toBeNull()
    expect((await mark(me)).error).toBeNull()
    await nearlyFull(me.id, 0)
    await sql("SELECT public.recount_user_storage()")
    const [truth] = await sql<{ bytes: string }>(
      `SELECT coalesce(sum(n), 0) AS bytes FROM (
         SELECT pg_column_size(p.*) AS n FROM public.profiles p WHERE p.id = $1
         UNION ALL SELECT pg_column_size(m.*) FROM public.procrastination_marks m WHERE m.user_id = $1
       ) s`,
      [me.id]
    )
    expect(await counted(me.id)).toBe(Number(truth.bytes))
  })
})

describe("the daily size question", () => {
  test("the server key may ask it, and gets a yes/no", async () => {
    const { data, error } = await admin().rpc("storage_needs_attention")
    expect(error).toBeNull()
    expect(typeof data).toBe("boolean")
  })

  test("a signed-in browser may not ask it", async () => {
    const me = await newUser("storage-question")
    const { error } = await me.client.rpc("storage_needs_attention")
    expect(error?.code).toBe("42501")
  })

  /** Inside a transaction that is always rolled back: the shared test database never sees the full person. */
  test("says yes once a person passes 80% of the allowance", async () => {
    const me = await newUser("storage-eighty")
    const db = await getClient()
    try {
      await db.query("BEGIN")
      await db.query(
        `INSERT INTO public.user_storage (user_id, bytes) VALUES ($1, public.user_storage_allowance() * 9 / 10)
         ON CONFLICT (user_id) DO UPDATE SET bytes = excluded.bytes`,
        [me.id]
      )
      const { rows } = await db.query("SELECT public.storage_needs_attention() AS yes")
      expect(rows[0].yes).toBe(true)
    } finally {
      await db.query("ROLLBACK").catch(() => {})
      await db.end()
    }
  })
})
