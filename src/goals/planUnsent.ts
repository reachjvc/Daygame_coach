/**
 * WHAT /plan HAS NOT SENT YET, KEPT OVER A RELOAD (Plans/plan-rounds.md).
 *
 * The account always wins on load, so an edit made with no signal, or whose save failed before the tab closed,
 * was dropped without a word. Now each open page keeps a note in this browser for as long as it holds something
 * the account has not accepted:
 *
 *   base   the plan and days the account was last known to hold (or the copy the page opened with);
 *   plan   the plan as it stands on screen.
 *
 * On the next load the difference between the two is worked out row by row and laid on what the account holds NOW
 * (`planStore/reconcile.ts`). A row nobody else touched is simply sent. A row that also changed on another device
 * waits for the person's choice, and the note stays until they have chosen.
 *
 * One note per open page, never one per browser: two tabs must not mix one's base with the other's plan. A page
 * holds a lock while it lives, so a load takes over only the notes of pages that are gone.
 *
 * `localStorage`, not the network and not IndexedDB: a write here has happened by the time the next line runs, so
 * a tab that crashes has lost nothing. The part above the line is pure.
 */

import type { NsPlan } from "./types"
import type { DayPatch } from "@/src/db/lifePlanDayTypes"
import type { PlanRows } from "@/src/db/lifePlanTypes"
import { planToRows } from "./lifePlanMapper"
import { loadNsPlan, serializeNsPlan } from "./northStarService"
import { sendableFingerprint } from "./lifePlanSync"
import { layDayPatches, patchesForPlan, type DayRecord } from "./lifePlanDayService"
import { applyChanges, isEmptyPending, pendingFromDiff, prunePending, type Pending } from "./planStore/pending"
import { chooseMine, onlyForced, rebase, type PlanConflict, type Rebased } from "./planStore/reconcile"

export interface UnsentNote {
  /** The plan row it was written for; null when the account had not answered. */
  planId: string | null
  at: number
  base: NsPlan
  baseDays: DayRecord
  plan: NsPlan
  /** The saves sent and never answered, oldest first: if one landed, the account already holds its `plan`. */
  sent?: SentSave[]
}

export interface SentSave {
  changeId: string
  plan: NsPlan
}

/** The plan of the last of these saves that landed, if any did. */
export function lastLanded(sent: readonly SentSave[] | undefined, applied: readonly string[]): NsPlan | undefined {
  return [...(sent ?? [])].reverse().find((s) => applied.includes(s.changeId))?.plan
}

/** `notes`, with a save that landed (its reply never came) taken as what the account was last known to hold. */
export function afterLanded(notes: UnsentNote[], applied: readonly string[]): UnsentNote[] {
  return notes.map((n) => {
    const plan = lastLanded(n.sent, applied)
    return plan ? { ...n, base: plan, sent: undefined } : n
  })
}

export interface UnsentConflict {
  conflicts: PlanConflict[]
  rebased: Rebased
  /** This browser's whole plan, for writing back a part the other side removed. */
  mine: PlanRows
}

export interface LaidPlan {
  /** The account's rows with what could be laid on them without a question. */
  rows: PlanRows
  /** What both sides changed, one entry per note. */
  conflicts: UnsentConflict[]
}

/** One note's change to the plan, as rows on the account's own ids, and that note's whole plan as rows. */
function changeOf(note: UnsentNote, onto: PlanRows, newId: () => string): { pending: Pending; mine: PlanRows } {
  const ids = new Map(onto.nodes.map((n) => [n.local_id, n.id]))
  const context = { planId: onto.plan_id, userId: onto.user_id, idFor: (local: string) => ids.get(local) ?? ids.set(local, newId()).get(local)! }
  const base = planToRows(note.base, context)
  const mine = planToRows(note.plan, context)
  const pending = pendingFromDiff(base, mine)

  // A part added here under a name the account already uses for something else (both devices count up from the same
  // number) is a new part, not an edit of theirs. The same part, sent before the page closed, is already equal.
  const known = new Set(base.nodes.map((n) => n.local_id))
  const added = new Set(((pending.changes.upsert.nodes ?? []) as Array<{ id: string; local_id: string }>).filter((n) => !known.has(n.local_id)).map((n) => n.id))
  const clashing = new Set<string>()
  for (const rows of Object.values(rebase(pending, onto).forced.changes.upsert)) {
    for (const row of (rows ?? []) as unknown as Array<Record<string, unknown>>) {
      for (const v of Object.values(row)) if (typeof v === "string" && added.has(v) && onto.nodes.some((n) => n.id === v)) clashing.add(v)
    }
  }
  if (clashing.size === 0) return { pending, mine }
  for (const [local, id] of ids) if (clashing.has(id)) ids.set(local, newId())
  const renamed = planToRows(note.plan, context)
  return { pending: pendingFromDiff(planToRows(note.base, context), renamed), mine: renamed }
}

/** Lay every note, oldest first, on what the account holds. */
export function layUnsent(notes: UnsentNote[], account: PlanRows, newId: () => string): LaidPlan {
  let rows = account
  const conflicts: UnsentConflict[] = []
  for (const note of [...notes].sort((a, b) => a.at - b.at)) {
    const { pending, mine } = changeOf(note, rows, newId)
    const change = prunePending(pending)
    if (isEmptyPending(change)) continue
    const result = rebase(change, rows)
    if (result.conflicts.length > 0) conflicts.push({ conflicts: result.conflicts, rebased: result, mine })
    rows = applyChanges(rows, result.keep.changes)
  }
  return { rows, conflicts }
}

/** `rows` with this browser's side of what both changed written over it, and nothing else: `rows` may hold newer edits. */
export function takeMine(conflicts: UnsentConflict[], rows: PlanRows): PlanRows {
  return conflicts.reduce((at, c) => applyChanges(at, chooseMine(onlyForced(c.rebased), c.mine, at).changes), rows)
}

/** The account's days with every note's own day edits on top, and the numbers both sides wrote differently. */
export function layUnsentDays(notes: UnsentNote[], account: DayRecord): { record: DayRecord; clashes: DayPatch[] } {
  let record = account
  const clashes: DayPatch[] = []
  for (const n of [...notes].sort((a, b) => a.at - b.at)) {
    const laid = layDayPatches(patchesForPlan(n.baseDays, n.plan), n.baseDays, record)
    record = laid.record
    clashes.push(...laid.clashes)
  }
  return { record, clashes }
}

// ------------------------------------------------------------------------------------ in this browser

const PREFIX = "plan-unsent:"
const LOCK = "plan-unsent:"

export interface UnsentKeeper {
  /** The notes of pages that are gone, for this account. */
  takeOver(): Promise<{ notes: UnsentNote[]; keys: string[] }>
  /** The key of this page's own note. */
  readonly key: string
  /**
   * The account holds this half of these notes now (or the person let it go): that half is no longer waiting. A note goes
   * when neither half is. Returns the keys that still wait, so a day the account never took outlives a saved plan.
   */
  landed(keys: string[], half: "plan" | "days"): string[]
  /** Keep this page's note. Throws when the browser refuses. */
  keep(note: Omit<UnsentNote, "at">): void
  /** Keep a note beside this page's own until a question about it is answered. Returns its key. */
  aside(note: UnsentNote): string[]
  /** Nothing is waiting any more. */
  clear(): void
  close(): void
}

function keysOf(account: string): string[] {
  const out: string[] = []
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i)
    if (key?.startsWith(`${PREFIX}${account}:`)) out.push(key)
  }
  return out
}

/** A plan is written several times over (base, plan, each unanswered save): turned to text once. */
const texts = new WeakMap<NsPlan, string>()
const textOf = (p: NsPlan) => texts.get(p) ?? (texts.set(p, serializeNsPlan(p)), texts.get(p)!)

const asText = (n: UnsentNote) =>
  JSON.stringify({
    planId: n.planId, at: n.at, base: textOf(n.base), baseDays: n.baseDays, plan: textOf(n.plan),
    ...(n.sent?.length ? { sent: n.sent.map((s) => ({ changeId: s.changeId, plan: textOf(s.plan) })) } : {}),
  })

/** Whether the page that wrote a note is still open. A note kept aside carries its page's own key and a suffix. */
async function lives(key: string): Promise<boolean> {
  try {
    if (!navigator.locks?.request) return false
    return await navigator.locks.request(LOCK + key.split("#")[0], { ifAvailable: true }, async (lock) => lock === null)
  } catch {
    return false
  }
}

function read(key: string): UnsentNote | null {
  try {
    const raw = JSON.parse(window.localStorage.getItem(key) ?? "null") as { planId: string | null; at: number; base: string; baseDays: DayRecord; plan: string; sent?: Array<{ changeId: string; plan: string }> } | null
    const base = raw && loadNsPlan(raw.base)
    const plan = raw && loadNsPlan(raw.plan)
    const sent = (raw?.sent ?? []).flatMap((s) => {
      const p = loadNsPlan(s.plan)
      return p ? [{ changeId: s.changeId, plan: p }] : []
    })
    return raw && base && plan
      ? { planId: raw.planId, at: raw.at, base, baseDays: raw.baseDays, plan, sent }
      : null
  } catch {
    return null
  }
}

export function openUnsent(account: string, pageId: string): UnsentKeeper {
  const own = `${PREFIX}${account}:${pageId}`
  let release: () => void = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  try {
    void navigator.locks?.request(LOCK + own, () => held).catch(() => {})
  } catch {
    /* No Web Locks: every note is taken over, and laying one twice changes nothing. */
  }
  let first = 0
  let written = false
  return {
    key: own,
    async takeOver() {
      try {
        const keys = keysOf(account).filter((k) => k !== own && !k.startsWith(`${own}#`))
        const gone: string[] = []
        for (const k of keys) if (!(await lives(k))) gone.push(k)
        const read_ = gone.map((k) => [k, read(k)] as const).filter((x): x is readonly [string, UnsentNote] => x[1] !== null)
        return { notes: read_.map(([, n]) => n), keys: read_.map(([k]) => k) }
      } catch {
        return { notes: [], keys: [] }
      }
    },
    landed(keys, half) {
      return keys.filter((k) => {
        const n = read(k)
        if (!n) return false
        const { daily, logged, notes, journal, numbers } = n.plan
        const left: UnsentNote = half === "plan" ? { ...n, base: n.plan, sent: undefined } : { ...n, baseDays: { daily, logged, notes, journal, numbers } }
        const waits = sendableFingerprint(left.base) !== sendableFingerprint(left.plan) || patchesForPlan(left.baseDays, left.plan).length > 0
        try {
          if (waits) window.localStorage.setItem(k, asText(left))
          else window.localStorage.removeItem(k)
        } catch {
          /* Storage refused: laying it again on the next load changes nothing. */
        }
        return waits
      })
    },
    keep(note) {
      first ||= Date.now()
      window.localStorage.setItem(own, asText({ ...note, at: first }))
      written = true
    },
    aside(note) {
      const key = `${own}#${note.at}`
      try {
        window.localStorage.setItem(key, asText(note))
        return [key]
      } catch {
        return []
      }
    },
    clear() {
      if (!written) return
      written = false
      first = 0
      try {
        window.localStorage.removeItem(own)
      } catch {
        /* As above. */
      }
    },
    close: () => release(),
  }
}

/** Every note of this account, for a copy that was thrown away on purpose. */
export function dropUnsent(account: string): void {
  try {
    for (const k of keysOf(account)) window.localStorage.removeItem(k)
  } catch {
    /* Nothing was kept. */
  }
}
