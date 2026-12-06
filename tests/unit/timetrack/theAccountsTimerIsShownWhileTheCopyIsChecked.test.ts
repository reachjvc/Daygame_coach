/**
 * `showAccountTimer` (openingProof.ts): what the first picture shows when this
 * browser's saved copy differs from what the account said about the running
 * timer. It returns a picture for the screen only; the saved copy is never
 * changed. Each test changes ONE thing.
 */

import { expect, test } from "vitest"

import { showAccountTimer, type OpeningProof } from "@/src/timetrack/openingProof"
import { runningEntry, startTimer } from "@/src/timetrack/timetrackService"

import { baseState } from "./helpers"

const NINE = new Date(2026, 7, 10, 9, 0).toISOString()
const TEN = new Date(2026, 7, 10, 10, 0).toISOString()
const NOON = new Date(2026, 7, 10, 12, 0).getTime()

const draft = (description: string, projectId: string | null = null) => ({ description, projectId, taskId: null, tagIds: [], billable: false })
const copyRunning = (description: string) => startTimer(baseState(), draft(description), NINE).state

const proof = (timer: OpeningProof["timer"]): OpeningProof => ({ readAt: NOON, timer })

test("the account's timer, unknown to the copy, is shown running from the account's start", () => {
  const shown = showAccountTimer(baseState(), proof({ id: "phone-1", startedAt: TEN, description: "Shopping", projectName: null }))
  const running = runningEntry(shown)
  expect(running?.id).toBe("phone-1")
  expect(running?.description).toBe("Shopping")
  expect(running?.start).toBe(TEN)
})

test("a timer the copy still has running, but the account does not, is not shown running", () => {
  const shown = showAccountTimer(copyRunning("Gym"), proof(null))
  expect(runningEntry(shown)).toBeNull()
})

test("the copy's timer and the account's are different entries: only the account's runs", () => {
  const shown = showAccountTimer(copyRunning("Gym"), proof({ id: "phone-1", startedAt: TEN, description: "Shopping", projectName: null }))
  expect(shown.entries.filter((e) => e.duration < 0).map((e) => e.description)).toEqual(["Shopping"])
})

test("the same entry renamed on the other device shows the new name and its start", () => {
  const copy = copyRunning("Gym")
  const id = runningEntry(copy)!.id
  const shown = showAccountTimer(copy, proof({ id, startedAt: TEN, description: "Gym and sauna", projectName: null }))
  const running = runningEntry(shown)
  expect(running?.id).toBe(id)
  expect(running?.description).toBe("Gym and sauna")
  expect(running?.start).toBe(TEN)
})

test("the account's project name finds this browser's project", () => {
  const base = baseState()
  const project = { ...base.projects[0] ?? ({} as never), id: "p-biz", name: "Business" }
  const withProject = { ...base, projects: [...base.projects, project] }
  const shown = showAccountTimer(withProject, proof({ id: "phone-1", startedAt: TEN, description: "Invoices", projectName: "Business" }))
  expect(runningEntry(shown)?.projectId).toBe("p-biz")
})

test("a project this browser does not have yet leaves the project empty, not wrong", () => {
  const shown = showAccountTimer(baseState(), proof({ id: "phone-1", startedAt: TEN, description: "Invoices", projectName: "Unheard of" }))
  expect(runningEntry(shown)?.projectId).toBeNull()
})

test("the saved copy itself is left as it was", () => {
  const copy = copyRunning("Gym")
  const before = JSON.stringify(copy)
  showAccountTimer(copy, proof({ id: "phone-1", startedAt: TEN, description: "Shopping", projectName: null }))
  expect(JSON.stringify(copy)).toBe(before)
})

test("finished entries are not touched", () => {
  const copy = copyRunning("Gym")
  const stoppedBefore = { ...copy, entries: [...copy.entries, { ...copy.entries[0], id: "old", description: "Old", duration: 600, stop: NINE }] }
  const shown = showAccountTimer(stoppedBefore, proof(null))
  expect(shown.entries.find((e) => e.id === "old")?.description).toBe("Old")
})
