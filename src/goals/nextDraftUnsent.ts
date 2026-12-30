/**
 * ANSWERS OF THE NEXT PLAN THE ACCOUNT HAS NOT CONFIRMED, kept in this browser (`plan-next-unsent:<account>`).
 *
 * Kept answer by answer, each beside what the account held when it was typed. So two tabs never erase each other's
 * answers, one answer that cannot be sent never takes the others with it, and an old answer is told apart from a newer
 * one written on another device.
 */

import { isDraftKey, isLongAnswer, type NextDraft } from "./nextPlanService"
import type { DraftPatch } from "./nextPlanClient"

type Answer = DraftPatch[string]
interface Kept {
  mine: Answer
  /** What the account held for this answer when it was typed; null for nothing. */
  was: Answer
}

const keyOf = (account: string) => `plan-next-unsent:${account}`
const same = (a: Answer | undefined, b: Answer | undefined) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
const isAnswer = (v: unknown): v is Answer => v === null || typeof v === "string" || (Array.isArray(v) && v.every((x) => typeof x === "string"))

function read(account: string): Record<string, Kept> {
  try {
    const raw = JSON.parse(window.localStorage.getItem(keyOf(account)) ?? "{}") as Record<string, Kept>
    return Object.fromEntries(Object.entries(raw).filter(([k, v]) => isDraftKey(k) && !!v && isAnswer(v.mine)))
  } catch {
    return {}
  }
}

function write(account: string, kept: Record<string, Kept>): void {
  try {
    if (Object.keys(kept).length === 0) window.localStorage.removeItem(keyOf(account))
    else window.localStorage.setItem(keyOf(account), JSON.stringify(kept))
  } catch {
    /* Storage refused: the answers are still on screen and still sent. */
  }
}

/** Keep these answers. `held` is what the account holds now. */
export function keepAnswers(account: string, patch: DraftPatch, held: NextDraft): void {
  const kept = read(account)
  for (const [k, mine] of Object.entries(patch)) kept[k] = { mine, was: kept[k] ? kept[k].was : (held[k] ?? null) }
  write(account, kept)
}

/** The account took these: each goes, unless a newer text was typed since. */
export function answersTaken(account: string, sent: DraftPatch): void {
  const kept = read(account)
  for (const [k, v] of Object.entries(sent)) {
    if (!kept[k]) continue
    if (same(kept[k].mine, v)) delete kept[k]
    else kept[k].was = v
  }
  write(account, kept)
}

/**
 * What still has to be sent, given what the account holds now. An answer nobody else changed is sent. One that was also
 * changed on another device: two texts are both kept, one under the other; a choice or a date stays as the account has it.
 */
export function answersToSend(account: string, held: NextDraft): DraftPatch {
  const out: DraftPatch = {}
  const settled: DraftPatch = {}
  for (const [k, { mine, was }] of Object.entries(read(account))) {
    const now = held[k] ?? null
    if (same(mine, now)) settled[k] = mine
    else if (same(was, now) || now === null) out[k] = mine
    else if (isLongAnswer(k) && typeof mine === "string" && typeof now === "string" && mine.trim() && !now.includes(mine)) {
      out[k] = mine.includes(now) ? mine : `${now}\n\n${mine}`
    } else settled[k] = mine
  }
  answersTaken(account, settled)
  keepAnswers(account, out, held)
  return out
}
