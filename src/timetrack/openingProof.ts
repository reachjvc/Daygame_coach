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
import { isRunning } from "./timetrackService"
import type { TimetrackState } from "./types"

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

/** True when this browser's copy shows exactly the timer the account had, and the proof is fresh. */
export function copyMatchesProof(state: TimetrackState, proof: OpeningProof, now: number): boolean {
  if (Math.abs(now - proof.readAt) > PROOF_VALID_FOR_MS) return false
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
