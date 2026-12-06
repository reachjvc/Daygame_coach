// @vitest-environment jsdom
/**
 * THE TRACKER OPENS ON THE RIGHT TIMER WHEN THE ACCOUNT HAS ALREADY CONFIRMED IT.
 *
 * The owner, 2026-12-02: it should "always just open on the right amount of
 * time that has passed / the right activity", not on "Checking…". The page's
 * server step reads the account's running timer (the opening proof). When this
 * browser's saved copy is exactly that timer, the first picture shows it with
 * its clock. A proof that differs from the copy shows the account's timer
 * instead (aReopenedPageShowsTheAccountsTimerAtOnce.test.tsx). A stale or
 * missing proof still says "Checking…" until the account answers.
 */

import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { STORAGE_KEY } from "@/src/timetrack/config"
import { PROOF_VALID_FOR_MS, type OpeningProof } from "@/src/timetrack/openingProof"
import { stateToRows } from "@/src/timetrack/timetrackMapperService"
import { startTimer } from "@/src/timetrack/timetrackService"
import type { TimetrackState } from "@/src/timetrack/types"

import { wait } from "./deviceHarness"
import { fakeAccount } from "./fakeAccount"
import { baseState } from "./helpers"

const NOON = new Date(2026, 7, 10, 12, 0, 0)
const NINE = new Date(2026, 7, 10, 9, 0).toISOString()

function phoneCopy(): TimetrackState {
  return startTimer(baseState(), { description: "Gym", projectId: null, taskId: null, tagIds: [], billable: false }, NINE).state
}

const gymEntry = (copy: TimetrackState) => copy.entries.find((e) => e.duration < 0)!

/** What the server would have read: Gym, running since nine */
function proofOfGym(copy: TimetrackState, readAt = NOON.getTime()): OpeningProof {
  const gym = gymEntry(copy)
  return { readAt, timer: { id: gym.id, startedAt: gym.start, description: gym.description, projectName: null, billable: gym.billable } }
}

let holdReads = false

/** The account does not answer until released, so only what the first picture holds can be seen */
function serveNothingYet(account: ReturnType<typeof fakeAccount>) {
  vi.stubGlobal("fetch", async (url: string, init?: { method?: string; body?: string }) => {
    if (!init?.method && holdReads) await new Promise<void>(() => {})
    return account.fetch(url, init)
  })
}

function asPhone() {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), media: query, addEventListener: () => {}, removeEventListener: () => {} }))
}

const bar = () => within(screen.getByTestId("run-bar"))

async function openWith(proof: OpeningProof | null, copy = phoneCopy()) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(copy))
  serveNothingYet(fakeAccount(stateToRows(copy, "user-1")))
  holdReads = true
  render(<TogglLab openingProof={proof} />)
  await wait(100)
}

beforeEach(() => {
  window.localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(NOON)
  holdReads = false
  Element.prototype.scrollIntoView = vi.fn()
  window.history.replaceState(null, "", "/test/toggl")
  asPhone()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

test("a proof that matches the saved copy: the first picture shows the timer, not Checking…", async () => {
  const copy = phoneCopy()
  await openWith(proofOfGym(copy), copy)
  // the account has not answered at all (reads held), yet the timer is already there
  expect(bar().getByText("Gym")).toBeInTheDocument()
  expect(bar().queryByText("Checking…")).toBeNull()
})

test("a proof that says nothing runs while the copy has a timer: the old timer is not drawn", async () => {
  await openWith({ readAt: NOON.getTime(), timer: null })
  expect(bar().queryByText("Gym")).toBeNull()
  expect(bar().queryByText("Checking…")).toBeNull()
})

test("a proof for a different start of the same entry: the account's start counts", async () => {
  const copy = phoneCopy()
  const proof = proofOfGym(copy)
  await openWith({ ...proof, timer: { ...proof.timer!, startedAt: new Date(2026, 7, 10, 10, 0).toISOString() } }, copy)
  expect(bar().getByText("2:00:00")).toBeInTheDocument()
})

test("a proof read too long ago (a stored page served with no signal): Checking…", async () => {
  const copy = phoneCopy()
  await openWith(proofOfGym(copy, NOON.getTime() - PROOF_VALID_FOR_MS - 1_000), copy)
  expect(bar().getByText("Checking…")).toBeInTheDocument()
})

test("no proof at all: Checking…, as before", async () => {
  await openWith(null)
  expect(bar().getByText("Checking…")).toBeInTheDocument()
})
