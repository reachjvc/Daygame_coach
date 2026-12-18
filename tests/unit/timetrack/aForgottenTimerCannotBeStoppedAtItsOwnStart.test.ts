/**
 * Time Log fixes, batch 1 (2026-12-18, u1-r2-04): "Stop at…" on a timer left running since yesterday.
 * Picking "Yesterday" on the day wheel snaps the end back to the start; the Stop button stayed on and
 * saved an entry of 0 seconds. The picker now says why and keeps the button off. One thing per test.
 */

import { describe, expect, test } from "vitest"

import { momentTooShort } from "@/src/timetrack/timeFixService"
import { startTimer } from "@/src/timetrack/timetrackService"
import type { EntryDraft } from "@/src/timetrack/types"

import { baseState } from "./helpers"

const at = (day: number, h: number, m = 0, s = 0) => new Date(2026, 10, day, h, m, s, 0).toISOString()
const draft: EntryDraft = { description: "Deep work", projectId: null, taskId: null, tagIds: [], billable: false }
const running = () => startTimer(baseState(), draft, at(3, 16, 17)).state

describe("a moment that gives the timer no length", () => {
  test("the moment the timer started is refused for Stop at, naming the timer", () => {
    expect(momentTooShort(running(), at(3, 16, 17), "stop")).toBe("That is when “Deep work” started. Pick a later time.")
  })

  test("the same is said for Switched at", () => {
    expect(momentTooShort(running(), at(3, 16, 17), "switch")).toMatch(/Pick a later time/)
  })

  test("a moment after the start is fine", () => {
    expect(momentTooShort(running(), at(3, 19, 0), "stop")).toBeNull()
  })

  test("Started at is not about the running timer's length", () => {
    expect(momentTooShort(running(), at(3, 16, 17), "start")).toBeNull()
  })

  test("with nothing running there is nothing to be too short", () => {
    expect(momentTooShort(baseState(), at(3, 16, 17), "stop")).toBeNull()
  })
})
