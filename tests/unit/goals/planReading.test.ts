/** An earlier plan is shown whole: everything a person wrote is in it (`src/goals/planReading.ts`). */
import { expect, it } from "vitest"
import { fullPlan } from "@/tests/support/fullLifePlan"
import { readPlan } from "@/src/goals/planReading"
import type { NsPlan } from "@/src/goals/types"

/** The fields that hold a person's own words, wherever they sit in a plan. */
const WORDS = new Set([
  "northStar", "text", "title", "sentence", "why", "painWhy", "feeling", "celebration", "reward", "stake", "what", "counter", "old", "evidence",
  "replacement", "ten", "purpose", "snapshot", "blockers", "identity", "magicMoments", "lessons", "nextOutcomes", "asks",
])
const LISTS = new Set(["reasonsList", "values", "currentValues"])
const MAPS = new Set(["rungs"])

function wordsOf(value: unknown, into: string[] = []): string[] {
  if (Array.isArray(value)) for (const v of value) wordsOf(v, into)
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (typeof v === "string" && WORDS.has(k) && v.trim()) into.push(v.trim())
      else if (LISTS.has(k) && Array.isArray(v)) into.push(...(v as string[]))
      else if (MAPS.has(k)) into.push(...Object.values(v as Record<string, string>))
      else wordsOf(v, into)
    }
  }
  return into
}

it("leaves out nothing the person wrote", () => {
  const plan = fullPlan()
  // The days are not part of the copy: they stay on the account.
  const written: Partial<NsPlan> = { ...plan, daily: {}, logged: {}, notes: {}, journal: {}, numbers: {} }
  const shown = readPlan(plan).flatMap((s) => s.lines.map((l) => l.text)).join("\n")
  const words = [...wordsOf(written), ...Object.values(plan.answers)]
  expect(words.length).toBeGreaterThan(30)
  expect(words.filter((w) => !shown.includes(w))).toEqual([])
})
