/**
 * THE POMODORO'S CLOCK ARITHMETIC, KEPT OUT OF THE HOOK SO IT CAN BE CHECKED ALONE.
 *
 * A round ends `workMinutes` after its timer STARTED, not after the page happened to open
 * (Plans/time-log-fixes.md v3-r3-02), and when the page only notices late (a locked phone
 * pauses the page), the timer stops where the round ended, not at the moment of waking
 * (v3-r3-01). `endsAt` is on this device's clock and entries are stamped on the server's,
 * hence the offset.
 */

import { epochSeconds } from "./timetrackFormatService"
import type { IsoDateTime } from "./types"

/**
 * When a focus round counted from the timer's own start ends, on the device's clock.
 * Null when that moment has already passed: a timer older than the focus length was not
 * running under a round (it may have begun before Pomodoro was on, or on another device),
 * and cutting it now would rewrite hours that were not part of any round.
 */
export function focusEndsAtFromStart(startIso: IsoDateTime, serverNowMs: number, workMinutes: number, offsetMs: number): number | null {
  const endsServerMs = epochSeconds(startIso) * 1000 + workMinutes * 60_000
  if (endsServerMs <= serverNowMs) return null
  return endsServerMs - offsetMs
}

/**
 * Where a round that ended at `endsAt` (device clock) stops its timer: at that moment,
 * but never before the timer began and never after now.
 */
export function stopMomentIso(endsAt: number, offsetMs: number, startIso: IsoDateTime, serverNowMs: number): IsoDateTime {
  const planned = endsAt + offsetMs
  const startMs = epochSeconds(startIso) * 1000
  return new Date(Math.min(serverNowMs, Math.max(startMs, planned))).toISOString()
}

/** How many whole seconds late the page noticed the end of a round */
export function secondsLate(endsAt: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - endsAt) / 1000))
}

/** Late enough that he must have been away, and worth saying so */
export const AWAY_AFTER_SECONDS = 60
