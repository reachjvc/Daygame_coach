/**
 * THE STOP BUTTON IN THE APP'S LOCK-SCREEN TIMER (Plans/app.md, step 7).
 *
 * The app tells the page "Stop was tapped, at this time" (TimerNoticePlugin.java).
 * This turns that into the same request the web notification's Stop sends
 * (`public/sw.js` -> `/api/timetrack/stop`): the account's own stop, a versioned
 * write that every other device then hears about. No second stop code exists.
 *
 * Kept apart from the page part so the rules can be tested alone:
 *   - nothing is sent unless a timer runs on the account;
 *   - the stop is stamped with the TAP's time, not the time the page got round to it;
 *   - a tap older than `TAP_VALID_FOR_MS` is dropped (an old tap must not stop a newer timer);
 *   - with no signal the answer is "retry", so the tap time is kept and it goes later.
 */

/** A tap this old is not acted on: the page was shut or offline for too long to know the person still wants it. */
export const TAP_VALID_FOR_MS = 5 * 60_000

export type StopOutcome =
  /** The account's timer is stopped, or already was: the notice can go. */
  | "done"
  /** No timer runs, or the tap is too old: nothing was sent. */
  | "nothing-to-stop"
  /** No answer from the server (no signal, or it is in trouble): keep the tap and try again. */
  | "retry"

export async function stopFromNotice(
  tappedAt: number,
  timer: { id: string } | null,
  now: number = Date.now(),
  send: typeof fetch = fetch,
): Promise<StopOutcome> {
  if (!timer) return "nothing-to-stop"
  if (now - tappedAt > TAP_VALID_FOR_MS) return "nothing-to-stop"
  let res: Response
  try {
    res = await send("/api/timetrack/stop", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId: timer.id, at: new Date(Math.min(tappedAt, now)).toISOString(), sentAt: new Date(now).toISOString() }),
    })
  } catch {
    return "retry"
  }
  // 5xx: the server is in trouble, so the stop is not made. Anything else is an answer
  // (stopped, already stopped, deleted, not this account's, signed out): asking again changes nothing.
  return res.status >= 500 ? "retry" : "done"
}
