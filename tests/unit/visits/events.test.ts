import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { describe, expect, it } from "vitest"

import { parseVisitBatch, readStepLines, stepLines } from "@/src/visits/events"

const ID = "3f2c1a9e-8b7d-4c6e-9f10-2a3b4c5d6e7f"
const batch = (over: Record<string, unknown> = {}) => ({ id: ID, kind: "quit", steps: [[1200, "s", "beliefs", "ans:cope", ""]], ...over })

/** The pattern the database column checks every stored step log against (the migration). */
function columnPattern(): RegExp {
  const sql = readFileSync(resolve(__dirname, "../../../supabase/migrations/20261222160000_site_visits.sql"), "utf8")
  const m = sql.match(/steps ~ '(.+)'\n/)
  if (!m) throw new Error("the steps check is missing from the migration")
  return new RegExp(m[1]!.replace(/\\n/g, "\n"))
}

describe("the visitor count's checks", () => {
  it("takes a batch of steps from the quit page", () => {
    expect(parseVisitBatch(batch())?.steps).toEqual([{ ms: 1200, kind: "s", tool: "beliefs", place: "ans:cope", what: "" }])
  })

  it("refuses a step that carries words, so typed text can never ride along", () => {
    expect(parseVisitBatch(batch({ steps: [[1200, "s", "beliefs", "I smoke when stressed", ""]] }))).toBeNull()
  })

  it("refuses an id that is not a random visit id", () => {
    expect(parseVisitBatch(batch({ id: "user-42" }))).toBeNull()
  })

  it("refuses a kind of step it does not know", () => {
    expect(parseVisitBatch(batch({ steps: [[5, "z", "", "", ""]] }))).toBeNull()
  })

  it("keeps the referring site as a bare host name", () => {
    expect(parseVisitBatch(batch({ ref: "www.Instagram.com" }))?.ref).toBe("instagram.com")
  })

  it("writes lines the database column accepts", () => {
    const b = parseVisitBatch(batch({ steps: [[0, "s", "", "pick", ""], [900, "a", "sos", "sos", "sos:breathe"], [950, "h"]] }))!
    expect(columnPattern().test(stepLines(b.steps))).toBe(true)
  })

  it("reads back what it wrote", () => {
    const b = parseVisitBatch(batch())!
    expect(readStepLines(stepLines(b.steps))).toEqual(b.steps)
  })
})
