/**
 * The opening proof (`openingProof.ts`) clears "Checking…" only for an exact match.
 * Each test changes ONE thing about an otherwise matching pair.
 */

import { expect, test } from "vitest"

import type { TimerRow } from "@/src/db/timetrackRepo"
import { copyMatchesProof, PROOF_VALID_FOR_MS, proofFromAccount } from "@/src/timetrack/openingProof"
import { startTimer } from "@/src/timetrack/timetrackService"

import { baseState } from "./helpers"

const START = new Date(2026, 7, 10, 9, 0).toISOString()
const NOW = new Date(2026, 7, 10, 12, 0).getTime()

const copy = () => startTimer(baseState(), { description: "Gym", projectId: null, taskId: null, tagIds: [], billable: false }, START).state
const runningId = (c: ReturnType<typeof copy>) => c.entries.find((e) => e.duration < 0)!.id

function accountRow(id: string, over: Partial<TimerRow> = {}): TimerRow {
  return { id, description: "Gym", projectName: null, startedAt: START, stoppedAt: null, deletedAt: null, updatedAt: "2026-08-10T09:00:00.000000+00:00", ...over }
}

test("the same timer, read just now, matches", () => {
  const c = copy()
  expect(copyMatchesProof(c, proofFromAccount([accountRow(runningId(c))], NOW)!, NOW)).toBe(true)
})

test("a renamed timer does not match", () => {
  const c = copy()
  expect(copyMatchesProof(c, proofFromAccount([accountRow(runningId(c), { description: "Reading" })], NOW)!, NOW)).toBe(false)
})

test("another entry running on the account does not match", () => {
  const c = copy()
  expect(copyMatchesProof(c, proofFromAccount([accountRow("someone-else")], NOW)!, NOW)).toBe(false)
})

test("a timer stopped elsewhere does not match", () => {
  const c = copy()
  expect(copyMatchesProof(c, proofFromAccount([], NOW)!, NOW)).toBe(false)
})

test("nothing running on either side matches", () => {
  expect(copyMatchesProof(baseState(), proofFromAccount([], NOW)!, NOW)).toBe(true)
})

test("a proof older than its limit does not match", () => {
  const c = copy()
  expect(copyMatchesProof(c, proofFromAccount([accountRow(runningId(c))], NOW)!, NOW + PROOF_VALID_FOR_MS + 1)).toBe(false)
})

test("two timers running on the account give no proof", () => {
  expect(proofFromAccount([accountRow("a"), accountRow("b")], NOW)).toBeNull()
})

test("a start half a second off does not match", () => {
  const c = copy()
  expect(copyMatchesProof(c, proofFromAccount([accountRow(runningId(c), { startedAt: new Date(Date.parse(START) + 500).toISOString() })], NOW)!, NOW)).toBe(false)
})

test("a timer made billable elsewhere does not match", () => {
  const c = copy()
  expect(copyMatchesProof(c, proofFromAccount([accountRow(runningId(c), { billable: true })], NOW)!, NOW)).toBe(false)
})
