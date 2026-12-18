/**
 * DELETE MY ACCOUNT (Plans/app.md, step 5b; both app stores require it).
 *
 * The route is called the way Next calls it, against the test database, as a
 * user each test makes. What it proves: the account and its rows are gone,
 * only after the confirm word, and nobody else's account is touched. That
 * every table's rows go with the login is proven for all tables at once by
 * tests/integration/db/userDataCascades.integration.test.ts.
 */
import { describe, expect, it, vi } from "vitest"
import { actAs, admin, asOwner, newUser } from "@/tests/db/harness"
import { call } from "./call"
import * as route from "@/app/api/account/delete/route"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)

async function exists(userId: string): Promise<boolean> {
  const { data } = await admin().auth.admin.getUserById(userId)
  return !!data.user
}

const quitAnswerRows = (userId: string) =>
  asOwner(async (q) => Number((await q(`select count(*) as n from public.quit_answers where user_id = $1`, [userId]))[0]!.n))

const profileRows = (userId: string) =>
  asOwner(async (q) => Number((await q(`select count(*) as n from public.profiles where id = $1`, [userId]))[0]!.n))

describe("deleting your account", () => {
  it("removes the login and the profile when the confirm word is sent", async () => {
    const me = await newUser("delete-me")
    expect(await profileRows(me.id)).toBe(1)
    actAs(me)

    const answer = await call(route.POST, "/api/account/delete", { method: "POST", body: { confirm: "DELETE" } })

    expect(answer.status).toBe(200)
    expect(await exists(me.id)).toBe(false)
    expect(await profileRows(me.id)).toBe(0)
  })

  it("deletes nothing without the confirm word", async () => {
    const me = await newUser("keep-me")
    actAs(me)

    const answer = await call(route.POST, "/api/account/delete", { method: "POST", body: { confirm: "delete" } })

    expect(answer.status).toBe(400)
    expect(await exists(me.id)).toBe(true)
  })

  it("deletes nothing when the request is not JSON", async () => {
    const me = await newUser("form-post")
    actAs(me)

    const answer = await call(route.POST, "/api/account/delete", {
      method: "POST",
      body: '{"confirm":"DELETE"}',
      headers: { "Content-Type": "text/plain" },
    })

    expect(answer.status).toBe(415)
    expect(await exists(me.id)).toBe(true)
  })

  it("leaves every other account alone", async () => {
    const me = await newUser("leaving")
    const other = await newUser("staying")
    actAs(me)

    await call(route.POST, "/api/account/delete", { method: "POST", body: { confirm: "DELETE" } })

    expect(await exists(other.id)).toBe(true)
    expect(await profileRows(other.id)).toBe(1)
  })

  it("removes the quit answers saved to the account (health data)", async () => {
    const me = await newUser("quit-answers")
    // Set up with plain SQL: the repo's save may need a stored yes, and this test is about deletion only.
    await asOwner((q) => q(`insert into public.quit_answers (user_id, answers) values ($1, '{}'::jsonb)`, [me.id]))
    expect(await quitAnswerRows(me.id)).toBe(1)
    actAs(me)

    await call(route.POST, "/api/account/delete", { method: "POST", body: { confirm: "DELETE" } })

    expect(await quitAnswerRows(me.id)).toBe(0)
  })
})
