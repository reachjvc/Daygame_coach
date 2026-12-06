// @vitest-environment jsdom
/**
 * THE PAGE OPENS ON THE TIMER THE ACCOUNT HAS, EVEN WHEN THIS BROWSER'S COPY IS OLD.
 *
 * The owner (2026-12-03, 2026-12-06): he starts or stops a timer on his phone,
 * opens the browser, and wants the right activity and the right clock at once,
 * not "Checking…" and not the old timer. The page's server step already read
 * the account's running timer (the opening proof); the screen shows it while
 * the account's full answer is still on its way.
 *
 * Not when this browser holds changes it has not sent: its copy may be newer
 * than the account then, so it keeps saying "Checking…".
 */

import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { TogglLab } from "@/src/timetrack/components/TogglLab"
import { PENDING_KEY, STORAGE_KEY } from "@/src/timetrack/config"
import type { OpeningProof } from "@/src/timetrack/openingProof"
import { stateToRows } from "@/src/timetrack/timetrackMapperService"
import { startTimer } from "@/src/timetrack/timetrackService"
import type { TimetrackState } from "@/src/timetrack/types"

import { wait } from "./deviceHarness"
import { fakeAccount } from "./fakeAccount"
import { baseState } from "./helpers"

const NOON = new Date(2026, 7, 10, 12, 0, 0)
const NINE = new Date(2026, 7, 10, 9, 0).toISOString()
const ELEVEN = new Date(2026, 7, 10, 11, 0).toISOString()

const draft = (description: string) => ({ description, projectId: null, taskId: null, tagIds: [], billable: false })

/** This browser's old copy: Gym running since nine */
const oldCopy = (): TimetrackState => startTimer(baseState(), draft("Gym"), NINE).state

/** What the phone did meanwhile: Gym stopped, Shopping started at eleven */
function shoppingOnTheAccount(): { state: TimetrackState; proof: OpeningProof } {
  const gym = startTimer(baseState(), draft("Gym"), NINE).state
  const state = startTimer(gym, draft("Shopping"), ELEVEN).state
  const shopping = state.entries.find((e) => e.duration < 0)!
  return {
    state,
    proof: { readAt: NOON.getTime(), timer: { id: shopping.id, startedAt: shopping.start, description: "Shopping", projectName: null, billable: false } },
  }
}

let release: () => void = () => {}

/** The account's full answer waits until `release()`, so only the first picture can be seen */
function holdTheAnswer(account: ReturnType<typeof fakeAccount>) {
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  vi.stubGlobal("fetch", async (url: string, init?: { method?: string; body?: string }) => {
    if (!init?.method) await gate
    return account.fetch(url, init)
  })
}

function asPhone() {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), media: query, addEventListener: () => {}, removeEventListener: () => {} }))
}

const bar = () => within(screen.getByTestId("run-bar"))

async function openOn(proof: OpeningProof | null, accountState: TimetrackState, copy = oldCopy()) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(copy))
  holdTheAnswer(fakeAccount(stateToRows(accountState, "user-1")))
  render(<TogglLab openingProof={proof} />)
  await wait(100)
}

beforeEach(() => {
  window.localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(NOON)
  Element.prototype.scrollIntoView = vi.fn()
  window.history.replaceState(null, "", "/test/toggl")
  asPhone()
})

afterEach(() => {
  release()
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

test("the account's timer is on the screen before the account's full answer", async () => {
  const { state, proof } = shoppingOnTheAccount()
  await openOn(proof, state)
  expect(bar().getByText("Shopping")).toBeInTheDocument()
  expect(bar().queryByText("Checking…")).toBeNull()
})

test("the old copy's timer is not drawn as running", async () => {
  const { state, proof } = shoppingOnTheAccount()
  await openOn(proof, state)
  expect(bar().queryByText("Gym")).toBeNull()
})

test("the clock counts from the account's start", async () => {
  const { state, proof } = shoppingOnTheAccount()
  await openOn(proof, state)
  expect(bar().getByText("1:00:00")).toBeInTheDocument()
})

test("a timer stopped on the other device: the bar shows nothing running, not Checking…", async () => {
  const stoppedOnAccount = startTimer(baseState(), draft("Gym"), NINE).state
  await openOn({ readAt: NOON.getTime(), timer: null }, { ...stoppedOnAccount, entries: [] })
  expect(bar().queryByText("Gym")).toBeNull()
  expect(bar().queryByText("Checking…")).toBeNull()
})

test("changes this browser has not sent yet: Checking…, the copy may be the newer one", async () => {
  const { state, proof } = shoppingOnTheAccount()
  const copy = oldCopy()
  window.localStorage.setItem(PENDING_KEY, JSON.stringify({ timetrack_entries: [stateToRows(copy, "user-1").timetrack_entries[0]] }))
  await openOn(proof, state, copy)
  expect(bar().getByText("Checking…")).toBeInTheDocument()
  expect(bar().queryByText("Shopping")).toBeNull()
})

test("no proof: Checking…, as before", async () => {
  const { state } = shoppingOnTheAccount()
  await openOn(null, state)
  expect(bar().getByText("Checking…")).toBeInTheDocument()
})
