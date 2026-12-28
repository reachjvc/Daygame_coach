/**
 * "YOUR SWAPS": the order its ideas are shown in (his note, 26 Dec: "we need more that are not just exercise").
 * The order (data/prep.json, tabs.gap.best) names ideas by their words; the ideas themselves live in data/pool.json.
 */
import { describe, expect, it } from "vitest"
import pool from "@/src/quit/page/data/pool.json"
import prep from "@/src/quit/page/data/prep.json"

const best = Object.entries(prep.tabs.gap.best)
const ideas = pool as unknown as Record<string, { t: string }[]>

describe("Your swaps: the order of the ideas", () => {
  it.each(best)("%s: the order names every idea of the pool exactly once", (id, order) => {
    expect([...order].sort()).toEqual(ideas[id].map((x) => x.t).sort())
  })
})
