/**
 * Time Log fixes, batch 1 (2026-12-18): the sheet says why a length or time is refused, never saves
 * an entry that ends where it starts, and a hand-made entry ends on a whole minute.
 * One thing per test.
 */

import { describe, expect, test } from "vitest"

import {
  SHEET_REFUSALS,
  createFromSheet,
  manualDraft,
  saveEdit,
  sheetDraftOf,
  typeDurationInto,
  typedDurationPreview,
} from "@/src/timetrack/phoneSheetService"
import { emptyDraft } from "@/src/timetrack/timetrackService"

import { baseState, entry } from "./helpers"

const at = (hm: string, seconds = 0) => {
  const [h, m] = hm.split(":").map(Number)
  return new Date(2026, 7, 10, h, m, seconds, 0).toISOString()
}

describe("a hand-made entry ends on a whole minute", () => {
  test("opened at 07:14:55, it ends 07:14:00 and starts 30 minutes before", () => {
    const draft = manualDraft(emptyDraft, at("07:14", 55))
    expect(draft.stop).toBe(at("07:14"))
    expect(draft.start).toBe(at("06:44"))
  })

  test("a typed length keeps that whole-minute end, so no entry starts on a hidden second", () => {
    const draft = manualDraft(emptyDraft, at("07:14", 55))
    const typed = typeDurationInto(draft, "130", at("07:14", 55), { isNew: true })
    expect(typed.draft?.start).toBe(at("05:44"))
  })
})

describe("a length of nothing is refused with its reason", () => {
  test("typing 0 says the length cannot be 0", () => {
    const draft = manualDraft(emptyDraft, at("12:00"))
    const typed = typeDurationInto(draft, "0", at("12:00"), { isNew: true })
    expect(typed.refusal).toBe(SHEET_REFUSALS.zeroLength)
  })
})

describe("the sheet never saves an entry that ends where it starts", () => {
  test("Create with the end equal to the start is refused", () => {
    const draft = { ...manualDraft(emptyDraft, at("12:00")), start: at("12:00"), stop: at("12:00") }
    const made = createFromSheet(baseState(), draft, at("12:30"))
    expect(made.created).toBeNull()
    expect(made.violations[0]?.message).toBe(SHEET_REFUSALS.stopBeforeStart)
  })

  test("Done with the end moved onto the start is refused and the entry stays as it was", () => {
    const state = baseState({ entries: [entry(1, "2026-08-10", "09:00", "10:00")] })
    const saved = state.entries[0]
    const outcome = saveEdit(state, "1", { stop: saved.start }, at("12:30"))
    expect(outcome.violations[0]?.message).toBe(SHEET_REFUSALS.stopBeforeStart)
    expect(outcome.state.entries[0].stop).toBe(saved.stop)
  })

  test("Done with only the name changed still saves, even on an entry that is already 0 seconds", () => {
    const zero = { ...entry(1, "2026-08-10", "09:00", "09:00"), description: "old" }
    const outcome = saveEdit(baseState({ entries: [zero] }), "1", { description: "new" }, at("12:30"))
    expect(outcome.violations).toEqual([])
    expect(sheetDraftOf(outcome.state.entries[0]).description).toBe("new")
  })
})

describe("the length box shows what it will be while typing", () => {
  test("1.25 reads as 1 h 25 min, in words", () => {
    expect(typedDurationPreview("1.25")).toBe("= 1 h 25 min")
  })

  test("1.50 reads as 1 h 50 min, not as one and a half hours", () => {
    expect(typedDurationPreview("1.50")).toBe("= 1 h 50 min")
  })

  test("digits fill from the right: 130 is 1 h 30 min", () => {
    expect(typedDurationPreview("130")).toBe("= 1 h 30 min")
  })

  test("45 is 45 min", () => {
    expect(typedDurationPreview("45")).toBe("= 45 min")
  })

  test("nothing typed shows nothing", () => {
    expect(typedDurationPreview("")).toBeNull()
  })

  test("a length of 0 says it cannot be saved", () => {
    expect(typedDurationPreview("0")).toBe(SHEET_REFUSALS.zeroLength)
  })

  test("a length over 999 hours says so", () => {
    expect(typedDurationPreview("9999h")).toBe(SHEET_REFUSALS.tooLong)
  })

  test("something unreadable says so", () => {
    expect(typedDurationPreview("abc")).toMatch(/Could not read that duration/)
  })
})
