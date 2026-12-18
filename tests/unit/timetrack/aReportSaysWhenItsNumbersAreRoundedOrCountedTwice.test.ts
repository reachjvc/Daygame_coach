/**
 * Time Log fixes, batch 1 (2026-12-18): a report says what bends its numbers, and its file has a Total.
 * One thing per test.
 */

import { describe, expect, test } from "vitest"

import { parseCsvRows } from "@/src/timetrack/importExportService"
import { buildSummary, defaultReportConfig, emptyFilters, roundingNote, summaryToCsv, tagGroupingNote } from "@/src/timetrack/reportsService"
import { epochSeconds } from "@/src/timetrack/timetrackFormatService"
import type { ReportConfig } from "@/src/timetrack/types"

import { NOW_ISO, baseState, entry } from "./helpers"

const NOW_SEC = epochSeconds(NOW_ISO)
const config = (): ReportConfig => ({
  ...defaultReportConfig("2026-08-10", 1, { enabled: false, mode: "nearest", minutes: 15 }),
  filters: emptyFilters({ start: "2026-08-03", end: "2026-08-10" }),
  tab: "summary",
})

describe("the rounding line", () => {
  test("rounding up to 15 minutes says so", () => {
    expect(roundingNote({ enabled: true, mode: "up", minutes: 15 })).toBe("Rounded up to 15 min")
  })

  test("rounding to the nearest 5 minutes says so", () => {
    expect(roundingNote({ enabled: true, mode: "nearest", minutes: 5 })).toBe("Rounded to the nearest 5 min")
  })

  test("rounding down says so", () => {
    expect(roundingNote({ enabled: true, mode: "down", minutes: 30 })).toBe("Rounded down to 30 min")
  })

  test("with rounding off there is no line", () => {
    expect(roundingNote({ enabled: false, mode: "up", minutes: 15 })).toBeNull()
  })
})

describe("the tag note", () => {
  test("says one entry counts under each of its tags", () => {
    expect(tagGroupingNote()).toMatch(/counts under each tag/)
  })
})

describe("the summary file", () => {
  const state = baseState({
    entries: [entry(1, "2026-08-10", "09:00", "10:00", { tagIds: ["50", "51"] }), entry(2, "2026-08-10", "11:00", "11:30")],
  })
  const report = buildSummary(state, { ...config(), grouping: "tag" }, NOW_SEC)

  test("ends with a Total row that is the real total, not the sum of the tag rows", () => {
    const rows = parseCsvRows(summaryToCsv(report, "Tag"))
    const total = rows.find((r) => r[0] === "Total")
    expect(total?.[1]).toBe("1:30:00")
  })

  test("a tag report's file carries the note about entries counting under each tag", () => {
    const text = summaryToCsv(report, "Tag", { byTag: true })
    expect(text).toContain(tagGroupingNote())
  })

  test("a file with rounding on carries the rounding line", () => {
    const text = summaryToCsv(report, "Tag", { rounding: { enabled: true, mode: "up", minutes: 15 } })
    expect(text).toContain("Rounded up to 15 min")
  })

  test("a file with rounding off has no rounding line", () => {
    expect(summaryToCsv(report, "Tag")).not.toContain("Rounded")
  })
})
