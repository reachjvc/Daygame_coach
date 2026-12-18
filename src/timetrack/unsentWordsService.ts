/**
 * WHAT LOG OUT SAYS ABOUT THE CHANGES THAT HAVE NOT REACHED THE ACCOUNT.
 *
 * "1 change hasn't reached your account yet" did not say which. The one that
 * matters most is a Stop: lose it and the timer keeps running on the account for
 * hours, so his day's total is wrong (Time Log QA u5-r2-03). A Stop is a queued
 * entry that now has an end while the copy it was based on had none.
 *
 * Pure: the queue and the bases it was written against in, sentences out.
 */

import type { TimetrackRows } from "@/src/db/timetrackTypes"
import type { Bases } from "./syncVersionService"

/** How many changes are named before the rest are counted */
export const NAMED_AT_MOST = 3

const quoted = (description: string) => (description.trim() ? `“${description.trim()}”` : "a timer without a name")

export function namedUnsentChanges(queue: Partial<TimetrackRows>, bases: Bases): string[] {
  const sentences: string[] = []
  for (const row of queue.timetrack_entries ?? []) {
    const base = bases[`timetrack_entries/${row.id}`]?.row as { stopped_at?: string | null } | null | undefined
    const name = quoted(row.description ?? "")
    if (row.deleted_at) sentences.push(`Your delete of ${name} has not reached your account.`)
    else if (row.stopped_at && base && !base.stopped_at) {
      sentences.push(`Your Stop of ${name} has not reached your account. If you log out now, the timer keeps running there until you stop it.`)
    } else sentences.push(`Your change to ${name} has not reached your account.`)
  }
  if (sentences.length <= NAMED_AT_MOST) return sentences
  return [...sentences.slice(0, NAMED_AT_MOST), `And ${sentences.length - NAMED_AT_MOST} more.`]
}
