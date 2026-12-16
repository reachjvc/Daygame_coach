/**
 * PROCRASTINATION MARKS, against the real schema: saved, read back, undone,
 * and nobody else's.
 */
import { describe, it, expect, vi } from "vitest"
import { randomUUID } from "node:crypto"
import { actAs, newUser } from "@/tests/db/harness"
import { addMark, deleteMark, MarkRefused, readMarks } from "@/src/db/procrastinationRepo"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)

const task = { entryId: "entry-1", description: "Writing the script", project: "Content" }

describe("procrastination marks", () => {
  it("a saved mark reads back with its reason and the task that was running", async () => {
    const a = await newUser("procrastination-save")
    actAs(a)
    const id = randomUUID()
    await addMark(a.id, { id, reason: "Phone", task })
    const [read] = await readMarks(a.id)
    expect(read).toMatchObject({ id, reason: "Phone", task })
  })

  it("the same mark sent twice is saved once", async () => {
    const a = await newUser("procrastination-retry")
    actAs(a)
    const id = randomUUID()
    await addMark(a.id, { id, reason: "Phone", task: null })
    await addMark(a.id, { id, reason: "Phone", task: null })
    expect(await readMarks(a.id)).toHaveLength(1)
  })

  it("undo removes only that mark", async () => {
    const a = await newUser("procrastination-undo")
    actAs(a)
    const keep = randomUUID()
    const drop = randomUUID()
    await addMark(a.id, { id: keep, reason: "Phone", task: null })
    await addMark(a.id, { id: drop, reason: "Phone", task: null })
    expect(await deleteMark(a.id, drop)).toBe(true)
    expect((await readMarks(a.id)).map((m) => m.id)).toEqual([keep])
  })

  it("a very long task with an emoji at the cut is still saved, shortened to 2000 characters", async () => {
    const a = await newUser("procrastination-long-task")
    actAs(a)
    const description = "a".repeat(1999) + "😀" + "b".repeat(50)
    const saved = await addMark(a.id, { id: randomUUID(), reason: "Phone", task: { ...task, description } })
    expect(Array.from(saved.task!.description)).toHaveLength(2000)
    expect(saved.task!.description.endsWith("😀")).toBe(true)
  })

  it("the database refuses an empty reason", async () => {
    const a = await newUser("procrastination-empty")
    actAs(a)
    await expect(addMark(a.id, { id: randomUUID(), reason: "   ", task: null })).rejects.toBeInstanceOf(MarkRefused)
  })

  it("another account cannot read, add to or undo someone's marks", async () => {
    const a = await newUser("procrastination-a")
    const b = await newUser("procrastination-b")
    actAs(a)
    const id = randomUUID()
    await addMark(a.id, { id, reason: "Phone", task: null })

    const read = await b.client.from("procrastination_marks").select("id").eq("user_id", a.id)
    expect(read.data ?? []).toEqual([])
    const add = await b.client.from("procrastination_marks").insert({ id: randomUUID(), user_id: a.id, reason: "x" })
    expect(add.error?.code).toBe("42501")
    await b.client.from("procrastination_marks").delete().eq("id", id)
    expect(await readMarks(a.id)).toHaveLength(1)
  })
})
