/** His buttons on /admin/feedback are server actions, reachable by a direct POST: only his accounts may change a note. */
import { beforeEach, describe, expect, it, vi } from "vitest"

const repo = vi.hoisted(() => ({ setFeedbackStatus: vi.fn(), deleteFeedback: vi.fn() }))
const who = vi.hoisted(() => ({ id: null as string | null }))
vi.mock("@/src/db/feedbackRepo", () => repo)
vi.mock("@/src/db/auth", () => ({ optionalUserId: async () => who.id }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))

import { markFeedback, removeFeedback } from "@/app/admin/feedback/actions"

const ID = "8c75ac0e-e4d2-4bad-801e-551742909afb"
const form = (fields: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(fields)) f.set(k, v)
  return f
}

beforeEach(() => {
  vi.stubEnv("FULL_SITE_ACCOUNTS", "owner-id")
  repo.setFeedbackStatus.mockReset()
  repo.deleteFeedback.mockReset()
})

describe("the feedback page's buttons", () => {
  it("refuse anyone but his accounts", async () => {
    who.id = "someone-else"
    await expect(removeFeedback(form({ id: ID }))).rejects.toThrow("Not allowed")
    await expect(markFeedback(form({ id: ID, status: "done" }))).rejects.toThrow("Not allowed")
    expect(repo.deleteFeedback).not.toHaveBeenCalled()
    expect(repo.setFeedbackStatus).not.toHaveBeenCalled()
  })
  it("mark a note read for him", async () => {
    who.id = "owner-id"
    await markFeedback(form({ id: ID, status: "done" }))
    expect(repo.setFeedbackStatus).toHaveBeenCalledWith(ID, "done")
  })
  it("refuse an id that is not a note's", async () => {
    who.id = "owner-id"
    await expect(removeFeedback(form({ id: "1 or 1=1" }))).rejects.toThrow("Not a note")
  })
})
