import { describe, expect, it } from "vitest"

import { buildReport, walk, type VisitInput } from "@/src/visits/report"
import { readStepLines } from "@/src/visits/events"

const visit = (id: string, steps: string, over: Partial<VisitInput> = {}): VisitInput => ({
  id,
  kind: "quit",
  started_at: "2026-12-22T13:00:00Z",
  src: null,
  ref: null,
  device: "phone",
  country: "DK",
  addiction: "nicotine",
  steps,
  ...over,
})

describe("the dashboard's numbers", () => {
  it("counts a screen's time only while the tab was in front", () => {
    // pick shown at 0, tab hidden 2 s later for 60 s, back for 3 s, then the next screen
    const w = walk(readStepLines("0|s||pick|\n2000|h|||\n62000|v|||\n65000|s||how|\n"))
    expect(w.screens[0]).toEqual({ tool: "", place: "pick", ms: 5000 })
  })

  it("leaves a last screen's time unknown when the tab was never seen leaving", () => {
    const w = walk(readStepLines("0|s||pick|\n4000|s||how|\n"))
    expect(w.screens[1]!.ms).toBeNull()
  })

  it("counts a visit as left on the last screen it saw", () => {
    const r = buildReport([visit("a", "0|s||pick|\n3000|s||how|\n9000|h|||\n"), visit("b", "0|s||pick|\n")])
    expect(r.start.find((s) => s.place === "how")).toMatchObject({ reached: 1, left: 1 })
  })

  it("counts every visit that reached a screen once, even when it came back to it", () => {
    const r = buildReport([visit("a", "0|s||pick|\n1000|s||how|\n2000|b|||\n2500|s||pick|\n")])
    expect(r.start.find((s) => s.place === "pick")!.reached).toBe(1)
  })

  it("lists a tool's screens with the visits that reached each", () => {
    const steps = "0|s||menu|\n1000|s|beliefs|g:feel|\n5000|s|beliefs|ans:cope|\n9000|a|beliefs|ans:cope|done:beliefs\n"
    const r = buildReport([visit("a", steps), visit("b", "0|s||menu|\n1000|s|beliefs|g:feel|\n")])
    const t = r.tools.find((x) => x.tool === "beliefs")!
    expect(t.screens.map((s) => [s.place, s.reached])).toEqual([["g:feel", 2], ["ans:cope", 1]])
  })

  it("credits a save to the post tag the visit came with", () => {
    const r = buildReport([visit("a", "0|s||pick|\n9000|a|||save:phone\n", { src: "snowglobe" })])
    expect(r.tags).toEqual([{ tag: "snowglobe", visits: 1, saved: 1, accounts: 0, coach: 0 }])
  })
})

describe("the dashboard's numbers, edge cases", () => {
  it("starts a screen's clock when the tab comes back, if it was drawn in the background", () => {
    const w = walk(readStepLines("0|s||pick|\n1000|h|||\n2000|s||how|\n50000|v|||\n53000|s||why|\n"))
    expect(w.screens.map((s) => s.ms)).toEqual([1000, 3000, null])
  })

  it("does not count a visit as stuck where it had just finished a tool", () => {
    const r = buildReport([visit("a", "0|s|sos|sos|\n5000|a|sos|sos|done:sos\n6000|h|||\n")])
    expect(r.tools.find((t) => t.tool === "sos")!.screens[0]!.left).toBe(0)
  })
})
