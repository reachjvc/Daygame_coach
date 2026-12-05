import { describe, expect, it } from "vitest"
import nicotine from "@/src/quit/data/nicotine.json"
import {
  EMPTY_SOS,
  eachText,
  freshVisit,
  isNewVisit,
  keptFor,
  niceDay,
  parseSos,
  recentCloseCall,
  ringClock,
  ringView,
  situationBars,
  VISIT_MS,
} from "@/src/quit/tools/sos/logic"
import { didYouUse } from "@/src/quit/wording"
import { moneyFor, moneyRuns, viewOf } from "@/src/quit/tools/record/logic"
import type { ViceAttempt, ViceReport } from "@/src/vice/types"

describe("the ring", () => {
  const t0 = 1_000_000
  it("starts full and ends at zero for 5, 10 and 15", () => {
    for (const m of [5, 10, 15]) {
      expect(ringView(m, t0, t0).leftMs).toBe(m * 60_000)
      expect(ringView(m, t0, t0 + m * 60_000)).toMatchObject({ leftMs: 0, over: true, running: false })
      expect(ringView(m, t0, t0 + 1000).running).toBe(true)
    }
  })
  it("a clock moved back never shows more than the full time; no start means idle", () => {
    expect(ringView(10, t0, t0 - 30_000).leftMs).toBe(600_000)
    expect(ringView(10, null, t0)).toMatchObject({ running: false, over: false, fraction: 1 })
  })
  it("formats mm:ss rounding up", () => {
    expect(ringClock(600_000)).toBe("10:00")
    expect(ringClock(59_001)).toBe("01:00")
    expect(ringClock(1)).toBe("00:01")
    expect(ringClock(0)).toBe("00:00")
  })
})

describe("a visit is fresh when the last ended or began over 60 minutes ago", () => {
  const now = 10 * VISIT_MS
  it("none yet, ended, old", () => {
    expect(isNewVisit(EMPTY_SOS, now)).toBe(true)
    expect(isNewVisit({ ...EMPTY_SOS, visit: now - 1000, ended: true }, now)).toBe(true)
    expect(isNewVisit({ ...EMPTY_SOS, visit: now - VISIT_MS - 1, ended: false }, now)).toBe(true)
  })
  it("a running visit under 60 minutes old goes on", () => {
    expect(isNewVisit({ ...EMPTY_SOS, visit: now - VISIT_MS + 1000 }, now)).toBe(false)
    expect(isNewVisit({ ...EMPTY_SOS, visit: now - 61 * 60_000 }, now)).toBe(true)
  })
  it("a fresh visit starts a ten-minute ring, drops the result, keeps reasons and best score", () => {
    const old = { ...EMPTY_SOS, visit: 5, ended: true, belief: "b1", reportId: "r", reportKind: "slip" as const, reasons: "my kids", best2048: 512, ringMinutes: 5 as const }
    expect(freshVisit(old, now)).toEqual({ ...EMPTY_SOS, visit: now, ringStartedAt: now, reasons: "my kids", best2048: 512 })
  })
})

describe("saved state is checked", () => {
  it("junk gives the empty state", () => {
    for (const j of [null, undefined, 5, "x", [], {}]) expect(parseSos(j)).toEqual(EMPTY_SOS)
  })
  it("keeps a good shape and drops bad fields", () => {
    const s = parseSos({ visit: 5, ended: true, ringMinutes: 15, ringStartedAt: 9, belief: "b2", reasons: "x".repeat(400), best2048: -3 })
    expect(s).toMatchObject({ visit: 5, ended: true, ringMinutes: 15, ringStartedAt: 9, belief: "b2", best2048: 0 })
    expect(s.reasons).toHaveLength(300)
  })
})

describe("a second close call inside five minutes updates the first", () => {
  const r = (id: string, at: string, wentThrough = false) => ({ id, at, wentThrough })
  it("finds the latest close call within five minutes", () => {
    const list = [r("a", "2026-11-19T10:00:00"), r("b", "2026-11-19T10:03:00")]
    expect(recentCloseCall(list, "2026-11-19T10:05:00")?.id).toBe("b")
    expect(recentCloseCall(list, "2026-11-19T10:09:00")).toBeNull()
    expect(recentCloseCall(list, "2026-11-19T10:08:01")).toBeNull()
  })
  it("never merges into a slip", () => {
    expect(recentCloseCall([r("s", "2026-11-19T10:00:00", true)], "2026-11-19T10:01:00")).toBeNull()
  })
})

describe("his own pattern", () => {
  const moments = (nicotine.riskyMoments as { id: string; label: string }[]).slice(0, 3)
  it("waits for three saves that name a situation", () => {
    const logs = [{ at: "x", where: moments[0].id }, { at: "y", where: "" }, { at: "z", where: moments[1].id }]
    expect(situationBars(logs, moments)).toMatchObject({ total: 2, ready: false })
  })
  it("orders bars by count and shares add to 100", () => {
    const logs = [moments[1].id, moments[1].id, moments[0].id].map((where) => ({ at: "x", where }))
    const p = situationBars(logs, moments)
    expect(p.ready).toBe(true)
    expect(p.bars.map((b) => [b.id, b.count, b.percent])).toEqual([[moments[1].id, 2, 67], [moments[0].id, 1, 33]])
  })
})

describe("money kept is the record's money", () => {
  const NOW = new Date(2026, 10, 19, 12, 0, 0).getTime()
  const TODAY = "2026-11-19"
  const base = { viceId: "nicotine", reports: [], goal: "stop", today: TODAY, nowMs: NOW, spends: [] }
  const unit = { perDay: 10, priceUsd: 0.5 }
  let n = 0
  const run = (startedOn: string, endedOn: string | null = null, endedByReportId: string | null = null): ViceAttempt => ({
    id: `a${++n}`, viceId: "nicotine", label: "x", startedOn, startedBy: "", structure: [], endedOn, endedByReportId, updatedAt: "2026-11-01T00:00:00.000Z", deletedAt: null,
  })
  const slip = (attemptId: string, day: string): ViceReport => ({
    id: `r${++n}`, attemptId, at: `${day}T12:00:00`, wentThrough: true, thought: "", ending: "other", closeness: null, withWhom: "", where: "", factors: [], didInstead: "", updatedAt: "2026-11-01T00:00:00.000Z", deletedAt: null,
  })

  it("10 cigarettes a day at 0.517 each for 30 clean days is about 155", () => {
    const k = keptFor({ ...base, runs: [run("2026-10-20")], quitDate: "2026-10-20", unit: { perDay: 10, priceUsd: 0.517 }, nowMs: new Date(2026, 10, 19, 0, 0, 0).getTime() })
    expect(Math.round(k!.amountUsd)).toBe(155)
  })
  it("after a slip it counts the clean time of every run, the slip day left out, like the record", () => {
    const first = run("2026-11-01", "2026-11-10")
    const second = run("2026-11-12")
    const k = keptFor({ ...base, runs: [first, second], reports: [slip(first.id, "2026-11-10")], quitDate: "2026-11-12", unit })
    // 9 days (1 to 10 Nov, the slip day left out) + 7.5 days (12 Nov to noon on the 19th) at $5 a day
    expect(k?.amountUsd).toBe(82.5)
    expect(k?.since).toBe("2026-11-01")
  })
  it("equals what the record counts for the same runs and spending", () => {
    const first = run("2026-11-01", "2026-11-10")
    const second = run("2026-11-12")
    const reports = [slip(first.id, "2026-11-10")]
    const spends = [{ id: "s", day: "2026-11-10", amount: 12.5, note: "" }]
    const k = keptFor({ ...base, runs: [first, second], reports, quitDate: "2026-11-12", unit, spends })
    const view = viewOf({ version: 1, attempts: [first, second], reports }, "nicotine", TODAY)
    expect(k?.amountUsd).toBe(moneyFor(moneyRuns(view.runs), unit, spends, NOW, null).money)
    expect(k?.spentUsd).toBe(12.5)
  })
  it("a past quit date with no run yet counts as one run from that date", () => {
    expect(keptFor({ ...base, runs: [], quitDate: "2026-11-17", unit: { perDay: 1, priceUsd: 14.07 } })?.amountUsd).toBeCloseTo(14.07 * 2.5, 2)
  })
  it("a past date with the goal \"later\" and no run counts nothing, as the record does", () => {
    expect(keptFor({ ...base, goal: "later", runs: [], quitDate: "2026-11-01", unit: { perDay: 1, priceUsd: 14 } })).toBeNull()
  })
  it("nothing without a past date or a run, a count, a price or a day of clean time", () => {
    const u = { perDay: 1, priceUsd: 14 }
    expect(keptFor({ ...base, runs: [], quitDate: null, unit: u })).toBeNull()
    expect(keptFor({ ...base, runs: [], quitDate: TODAY, unit: u })).toBeNull()
    expect(keptFor({ ...base, runs: [], quitDate: "2026-11-25", unit: u })).toBeNull()
    expect(keptFor({ ...base, runs: [], quitDate: "2026-11-01", unit: null })).toBeNull()
    expect(keptFor({ ...base, runs: [], quitDate: "2026-11-01", unit: { ...u, perDay: 0 } })).toBeNull()
    expect(keptFor({ ...base, runs: [], quitDate: "2026-11-01", unit: { ...u, perDay: null } })).toBeNull()
    expect(keptFor({ ...base, runs: [], quitDate: "2026-11-01", unit: { ...u, priceUsd: 0 } })).toBeNull()
    expect(keptFor({ ...base, runs: [run(TODAY)], quitDate: TODAY, unit: u })).toBeNull()
  })
  it("writes a day plainly", () => {
    expect(niceDay("2026-10-20")).toBe("20 Oct 2026")
  })
})

describe("the question after", () => {
  it("fits the unit, or says it", () => {
    expect(didYouUse({ id: "vape" })).toBe("Did you vape?")
    expect(didYouUse(null)).toBe("Did you use it?")
  })
})

describe("the price of one", () => {
  it("shows cents, and a third decimal only when it is not a zero", () => {
    expect(eachText(0.5)).toBe("$0.50")
    expect(eachText(0.52)).toBe("$0.52")
    expect(eachText(0.475)).toBe("$0.475")
    expect(eachText(14.07)).toBe("$14.07")
  })
})
