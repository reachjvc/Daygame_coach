// @vitest-environment jsdom
/** What Log Out counts as not saved yet (`src/goals/planFlush.ts`). */
import { afterEach, describe, expect, it } from "vitest"
import { registerPlanPage, unsentPlanChanges } from "@/src/goals/planFlush"

afterEach(() => window.localStorage.clear())

describe("unsent plan changes", () => {
  it("counts the note of a page that is closed", () => {
    window.localStorage.setItem("plan-unsent:a:gone", "{}")
    expect(unsentPlanChanges()).toBe(1)
  })

  it("counts the open page's changes once", () => {
    window.localStorage.setItem("plan-unsent:a:open", "{}")
    const undo = registerPlanPage({ flush: async () => {}, unsent: () => 2, noteKey: "plan-unsent:a:open" })
    expect(unsentPlanChanges()).toBe(2)
    undo()
  })

  it("counts waiting answers of a next plan and the new version's outbox", () => {
    window.localStorage.setItem("plan-next-unsent:a", JSON.stringify({ why: {}, star: {} }))
    window.localStorage.setItem("plan-outbox:a|tab", "3")
    expect(unsentPlanChanges()).toBe(5)
  })
})
