/**
 * A PERSON CANNOT SET THEIR OWN XP, LEVEL OR "SCENARIOS COMPLETED".
 *
 * They are earned numbers, so only the server writes them
 * (20261219100000_storage_allowance_and_earned_numbers.sql). The rest of the
 * profile stays the person's own to change.
 */
import { describe, test, expect } from "vitest"
import { admin, newUser } from "@/tests/db/harness"

describe("profile numbers, from a signed-in browser", () => {
  test.each(["xp", "level", "scenarios_completed"])("an update of %s is refused, and the number stays", async (column) => {
    const me = await newUser(`earned-${column}`)
    const { error } = await me.client.from("profiles").update({ [column]: 9999 }).eq("id", me.id)
    expect(error?.code).toBe("42501")
    const { data } = await admin().from("profiles").select(column).eq("id", me.id).single()
    expect((data as Record<string, unknown> | null)?.[column]).not.toBe(9999)
  })

  test("the person's own name can still be changed", async () => {
    const me = await newUser("earned-name")
    const { error } = await me.client.from("profiles").update({ full_name: "New Name" }).eq("id", me.id)
    expect(error).toBeNull()
  })
})
