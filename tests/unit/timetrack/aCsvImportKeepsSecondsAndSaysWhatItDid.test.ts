import { describe, expect, test } from "vitest"

import { importEntriesCsv } from "@/src/timetrack/importExportService"

import { NOW_ISO, baseState, entry } from "./helpers"

/**
 * Time Log fixes, batch 1 (2026-12-18): what a Toggl file says must be what is saved,
 * and the import must say what it did. One thing per test.
 */
const togglHeader = "Description,Start date,Start time,End date,End time,Duration"

describe("a Toggl file with seconds", () => {
  test("a start and end with seconds are saved to the second", () => {
    const csv = `${togglHeader}\nShort,2026-08-10,09:14:37,2026-08-10,09:15:12,00:00:35`
    const result = importEntriesCsv(baseState(), csv, NOW_ISO)
    expect(result.imported).toBe(1)
    expect(result.state.entries[0].duration).toBe(35)
  })

  test("an entry of 20 seconds is 20 seconds, not 0", () => {
    const csv = `${togglHeader}\nTiny,2026-08-10,11:00:00,2026-08-10,11:00:20,00:00:20`
    const result = importEntriesCsv(baseState(), csv, NOW_ISO)
    expect(result.state.entries[0].duration).toBe(20)
  })

  test("12-hour times with seconds are read to the second", () => {
    const csv = `${togglHeader}\nPm,2026-08-10,01:00:10 PM,2026-08-10,01:00:50 PM,00:00:40`
    const result = importEntriesCsv(baseState(), csv, NOW_ISO)
    expect(result.state.entries[0].duration).toBe(40)
  })

  test("times without seconds still import as before", () => {
    const csv = `${togglHeader}\nPlain,2026-08-10,09:00,2026-08-10,10:30,01:30:00`
    const result = importEntriesCsv(baseState(), csv, NOW_ISO)
    expect(result.state.entries[0].duration).toBe(5400)
  })
})

describe("a file of 0-second rows", () => {
  test("the import counts the rows that came out as 0 seconds", () => {
    const csv = `${togglHeader}\nNone,2026-08-10,09:00:00,2026-08-10,09:00:00,00:00:00\nReal,2026-08-10,10:00,2026-08-10,11:00,01:00:00`
    const result = importEntriesCsv(baseState(), csv, NOW_ISO)
    expect(result.zeroLength).toBe(1)
  })
})

describe("a file with another column separator", () => {
  test("a semicolon file imports like a comma file", () => {
    const csv = `Description;Start date;Start time;Duration\nSemi;2026-08-10;09:00;1:00`
    const result = importEntriesCsv(baseState(), csv, NOW_ISO)
    expect(result.imported).toBe(1)
    expect(result.state.entries[0].duration).toBe(3600)
  })

  test("a tab file imports like a comma file", () => {
    const csv = `Description\tStart date\tStart time\tDuration\nTabbed\t2026-08-10\t09:00\t1:00`
    const result = importEntriesCsv(baseState(), csv, NOW_ISO)
    expect(result.imported).toBe(1)
  })

  test("a comma inside a quoted cell of a semicolon file stays in the cell", () => {
    const csv = `Description;Start date;Start time;Duration\n"a, b";2026-08-10;09:00;1:00`
    const result = importEntriesCsv(baseState(), csv, NOW_ISO)
    expect(result.state.entries[0].description).toBe("a, b")
  })
})

describe("a file that is already in the Time Log", () => {
  const existing = () => {
    const e = entry(1, "2026-08-10", "09:00", "10:00")
    return { ...e, description: "Kickoff", at: "2026-12-01T08:00:00.000Z" }
  }
  const csv = `Description,Start,Stop\nKickoff,${existing().start},${existing().stop}\nNew one,2026-08-10T11:00:00.000Z,2026-08-10T12:00:00.000Z`

  test("rows that match an entry already there are counted and dated", () => {
    const result = importEntriesCsv(baseState({ entries: [existing()] }), csv, NOW_ISO)
    expect(result.alreadyThere).toBe(1)
    expect(result.alreadyThereSince).toBe("2026-12-01T08:00:00.000Z")
  })

  test("by default the matching rows are still imported (twin rows are real)", () => {
    const result = importEntriesCsv(baseState({ entries: [existing()] }), csv, NOW_ISO)
    expect(result.imported).toBe(2)
  })

  test("when asked to skip them, only the new rows are imported", () => {
    const result = importEntriesCsv(baseState({ entries: [existing()] }), csv, NOW_ISO, { skipExisting: true })
    expect(result.imported).toBe(1)
    expect(result.state.entries.map((e) => e.description)).toContain("New one")
  })

  test("two identical rows inside one file are not 'already there'", () => {
    const twins = "Description,Start,Stop\nSame,2026-08-10T09:00:00.000Z,2026-08-10T10:00:00.000Z\nSame,2026-08-10T09:00:00.000Z,2026-08-10T10:00:00.000Z"
    const result = importEntriesCsv(baseState(), twins, NOW_ISO)
    expect(result.alreadyThere).toBe(0)
    expect(result.imported).toBe(2)
  })
})
