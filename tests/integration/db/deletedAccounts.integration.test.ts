/**
 * THE LIST OF DELETED ACCOUNTS (20261218110000_deleted_accounts.sql).
 *
 * Backup copies made before an account was deleted still hold that person. After
 * any restore, every id on this list is deleted again. So what must hold: a
 * deleted account is on the list, nobody else is, the list keeps no name or
 * email, no client can read or change it, and the documented clean-up step
 * (docs/tech/database-and-backups.md, "After any restore") really removes a
 * person who came back.
 */
import { describe, expect, it, vi } from "vitest"
import { actAs, admin, asOwner, newUser } from "@/tests/db/harness"
import { call } from "../routes/call"
import * as route from "@/app/api/account/delete/route"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)

const listed = (accountId: string) =>
  asOwner((q) => q(`select account_id, deleted_at from public.deleted_accounts where account_id = $1`, [accountId]))

async function deleteThroughTheApp(user: Awaited<ReturnType<typeof newUser>>): Promise<void> {
  actAs(user)
  const answer = await call(route.POST, "/api/account/delete", { method: "POST", body: { confirm: "DELETE" } })
  expect(answer.status).toBe(200)
}

describe("the list of deleted accounts", () => {
  it("holds an account's id and the time once it is deleted", async () => {
    const me = await newUser("listed")
    expect(await listed(me.id)).toHaveLength(0)

    await deleteThroughTheApp(me)

    const rows = await listed(me.id)
    expect(rows).toHaveLength(1)
    expect(Date.now() - new Date(rows[0]!.deleted_at as string).getTime()).toBeLessThan(5 * 60_000)
  })

  it("does not hold an account that was not deleted", async () => {
    const leaving = await newUser("leaving")
    const staying = await newUser("staying")

    await deleteThroughTheApp(leaving)

    expect(await listed(staying.id)).toHaveLength(0)
  })

  it("does not hold an account whose profile row alone was removed, login still alive", async () => {
    const me = await newUser("profile-only")

    await asOwner((q) => q(`delete from public.profiles where id = $1`, [me.id]))

    expect(await listed(me.id)).toHaveLength(0)
    const { data } = await admin().auth.admin.getUserById(me.id)
    expect(data.user).not.toBeNull()
  })

  it("keeps nothing but the id and the time", async () => {
    const columns = await asOwner((q) =>
      q(
        `select column_name from information_schema.columns
          where table_schema = 'public' and table_name = 'deleted_accounts' order by column_name`
      )
    )

    expect(columns.map((c) => c.column_name)).toEqual(["account_id", "deleted_at"])
  })

  it("lets no signed-in person read, add or remove an entry", async () => {
    const me = await newUser("client-no")
    const other = await newUser("client-other")
    await deleteThroughTheApp(other)

    const read = await me.client.from("deleted_accounts").select("account_id")
    const add = await me.client.from("deleted_accounts").insert({ account_id: me.id })
    const remove = await me.client.from("deleted_accounts").delete().eq("account_id", other.id)

    expect([read.error?.code, add.error?.code, remove.error?.code]).toEqual(["42501", "42501", "42501"])
    expect(await listed(other.id)).toHaveLength(1)
  })

  it("has row security on and no policy at all", async () => {
    const [table] = await asOwner((q) =>
      q(`select relrowsecurity as rls from pg_class where oid = 'public.deleted_accounts'::regclass`)
    )
    const policies = await asOwner((q) => q(`select 1 from pg_policies where tablename = 'deleted_accounts'`))

    expect(table!.rls).toBe(true)
    expect(policies).toHaveLength(0)
  })

  it("the clean-up step after a restore removes a listed account that came back, and keeps it listed", async () => {
    // A restored copy brings back a person who was deleted later. Simulate: a live account that is on the list.
    const returned = await newUser("came-back")
    const bystander = await newUser("bystander")
    await asOwner((q) => q(`insert into public.deleted_accounts (account_id) values ($1)`, [returned.id]))

    // The statement written in docs/tech/database-and-backups.md, "After any restore".
    await asOwner((q) => q(`delete from auth.users where id in (select account_id from public.deleted_accounts)`))

    expect((await admin().auth.admin.getUserById(returned.id)).data.user).toBeNull()
    expect((await admin().auth.admin.getUserById(bystander.id)).data.user).not.toBeNull()
    expect(await listed(returned.id)).toHaveLength(1)
  })
})
