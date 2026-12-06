/**
 * WHAT THE ACCOUNT SAID ABOUT THE RUNNING TIMER WHEN THE PAGE WAS BUILT.
 *
 * The owner (2026-11-28, again 2026-12-02): the tracker should open already on
 * the right activity and the right clock, never on "Checking…". The page's
 * server step knows who is signed in, so it can read that person's running
 * timer in the same breath and hand it over as an `OpeningProof`. The browser
 * keeps showing its own saved copy (it works with no signal), and this proof
 * says that copy is current: same entry, same start, same name. Only then is
 * the first picture drawn without "Checking…".
 *
 * Anything short of an exact match, an old proof, or no proof at all keeps
 * today's behaviour: "Checking…" until the account answers.
 */

import type { TimerRow } from "@/src/db/timetrackRepo"
import { CREATED_WITH } from "./config"
import { isRunning, runningDurationValue, selfMember } from "./timetrackService"
import type { TimeEntry, TimetrackState } from "./types"

export interface OpeningProof {
  /** The server's clock (ms) when it read the account */
  readAt: number
  /** The one running timer on the account, or null when none runs */
  timer: { id: string; startedAt: string; description: string; projectName: string | null; billable?: boolean } | null
}

/** A proof older than this is not trusted (a stored page served with no signal, a slow phone) */
export const PROOF_VALID_FOR_MS = 10_000

/** The proof from the account's running entries. More than one running: no proof, the check sorts it out. */
export function proofFromAccount(rows: TimerRow[], readAt: number): OpeningProof | null {
  const running = rows.filter((r) => r.stoppedAt === null && r.deletedAt === null)
  if (running.length > 1) return null
  const [only] = running
  return {
    readAt,
    timer: only ? { id: only.id, startedAt: only.startedAt, description: only.description, projectName: only.projectName, billable: only.billable } : null,
  }
}

/** True while the proof is recent enough to be trusted (`PROOF_VALID_FOR_MS`) */
export function proofIsFresh(proof: OpeningProof, now: number): boolean {
  return Math.abs(now - proof.readAt) <= PROOF_VALID_FOR_MS
}

/** True when this browser's copy shows exactly the timer the account had, and the proof is fresh. */
export function copyMatchesProof(state: TimetrackState, proof: OpeningProof, now: number): boolean {
  if (!proofIsFresh(proof, now)) return false
  const running = state.entries.filter((e) => isRunning(e) && !e.serverDeletedAt)
  if (running.length > 1) return false
  const [mine] = running
  if (!mine || !proof.timer) return !mine && !proof.timer
  if (mine.id !== proof.timer.id) return false
  // to the millisecond: two starts under a second apart are two different timers
  if (Date.parse(mine.start) !== Date.parse(proof.timer.startedAt)) return false
  if (proof.timer.billable !== undefined && mine.billable !== proof.timer.billable) return false
  if (mine.description !== proof.timer.description) return false
  const projectName = mine.projectId ? (state.projects.find((p) => p.id === mine.projectId)?.name ?? null) : null
  return projectName === proof.timer.projectName
}

/**
 * THE PICTURE TO DRAW WHILE THE ACCOUNT HAS NOT ANSWERED YET, WHEN THE ACCOUNT'S
 * TIMER IS NOT THE ONE THIS BROWSER HOLDS.
 *
 * The owner (2026-12-06): reopening the page was slower and showed "Checking…"
 * instead of the clock. The page already knows what the account says is
 * running, so the screen shows that timer at once: the account's name, the
 * account's start, a clock that counts from it. A timer this copy still has
 * running that the account does not is left out of the picture.
 *
 * A PICTURE ONLY. The saved copy is never changed and nothing here is sent: the
 * tracker's edits are updates applied to the real copy, so a tap in the first
 * seconds cannot write this picture back. The account's full answer replaces
 * it a moment later.
 *
 * Finished entries are untouched. A project this browser has not heard of yet is
 * left empty rather than guessed; the answer fills it in.
 */
export function showAccountTimer(state: TimetrackState, proof: OpeningProof): TimetrackState {
  const others = state.entries.filter((e) => !(isRunning(e) && !e.serverDeletedAt))
  const theirs = proof.timer
  if (!theirs) return { ...state, entries: others }
  const mine = state.entries.find((e) => e.id === theirs.id)
  const projectId = theirs.projectName ? ((state.projects.find((p) => p.name === theirs.projectName && p.active) ?? state.projects.find((p) => p.name === theirs.projectName))?.id ?? null) : null
  const entry: TimeEntry = {
    ...(mine ?? {
      id: theirs.id,
      workspaceId: state.workspace.id,
      userId: selfMember(state).id,
      taskId: null,
      tagIds: [],
      duronly: false,
      sharedWith: [],
      createdWith: CREATED_WITH,
      sourceEventId: null,
      at: theirs.startedAt,
      serverDeletedAt: null,
    }),
    description: theirs.description,
    projectId,
    billable: theirs.billable ?? mine?.billable ?? false,
    start: theirs.startedAt,
    stop: null,
    duration: runningDurationValue(theirs.startedAt),
  }
  return { ...state, entries: [entry, ...others.filter((e) => e.id !== theirs.id)] }
}

/**
 * THE ONE TIMER THE REST OF THE APP SHOWS (`/api/timetrack/running`).
 *
 * Unlike `proofFromAccount`, two running timers are not "no answer": the
 * newest one is the one a person is on. The Time Log's own check sorts out the
 * older one.
 */
export function latestRunningTimer(rows: TimerRow[], readAt: number): OpeningProof {
  const running = rows.filter((r) => r.stoppedAt === null && r.deletedAt === null).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  const [only] = running
  return {
    readAt,
    timer: only ? { id: only.id, startedAt: only.startedAt, description: only.description, projectName: only.projectName, billable: only.billable } : null,
  }
}
