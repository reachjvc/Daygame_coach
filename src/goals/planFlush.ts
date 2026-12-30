/**
 * A WAY FOR OTHER PARTS OF THE APP TO ASK THE PLAN PAGE TO SEND WHAT IT HOLDS.
 *
 * The plan page keeps edits for a few seconds before sending them. Log Out ends
 * the session and wipes this browser's copies, so unless the page is asked to
 * send first, what was typed in those seconds is lost (the send on `pagehide`
 * comes after sign-out and is refused). The page registers itself here while it
 * is open; Log Out asks it to send, waits for the answer, and counts what is
 * still unsent the way the time tracker's unsent changes are counted.
 */

export interface PlanPageSaver {
  /** Send the plan's and the day's waiting changes now; settles when the answers are in. */
  flush: () => Promise<void>
  /** How many changes the account has not accepted yet (0 when all is sent). */
  unsent: () => number
  /** Its own note in this browser: what that holds is in `unsent` already. */
  noteKey?: string
}

let saver: PlanPageSaver | null = null

/** Called by the open plan page. Returns the undo. */
export function registerPlanPage(next: PlanPageSaver): () => void {
  saver = next
  return () => {
    if (saver === next) saver = null
  }
}

/** Ask the open plan page, if any, to send everything now. */
export async function flushPlanPage(): Promise<void> {
  try {
    await saver?.flush()
  } catch {
    // A failed send shows up in `unsentPlanChanges`.
  }
}

/**
 * What this browser holds of the plan that the account has not accepted, whoever's page wrote it: the open plan page's
 * count, the notes kept by pages that closed (`planUnsent.ts`), answers of a next plan (`useNextDraft`) and the new
 * version's outbox. Signing out wipes all of them, so Log Out asks first.
 */
export function unsentPlanChanges(): number {
  let count = 0
  try {
    count = saver?.unsent() ?? 0
    const store = window.localStorage
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i) ?? ""
      if (key.startsWith("plan-unsent:") && key !== saver?.noteKey) count += 1
      else if (key.startsWith("plan-next-unsent:")) count += Object.keys(JSON.parse(store.getItem(key) ?? "{}") as object).length
      else if (key.startsWith("plan-outbox:")) count += Number(store.getItem(key)) || 0
    }
  } catch {
    // Storage refused: nothing is kept there.
  }
  return count
}
