/**
 * WHAT THE ENGINE HOLDS FOR A CHANGE THAT IS NOT CONFIRMED YET, AND THE ARITHMETIC ON IT.
 *
 * A `Pending` is the rows a change writes and removes (`PlanChanges`, as `diffPlanRows` makes them)
 * plus, for every row it touches, what that row was when the change began (`base`). The base is what
 * lets the engine tell, on a later load or after a refused save, whether the other side changed the
 * same row (`reconcile.ts`). Everything here is pure.
 */

import { PLAN_ROW_KEYS, type PlanChanges, type PlanRows, type RowTable } from "@/src/db/lifePlanTypes"
import { diffPlanRows, rowKey, rowKeyColumns, sameRow, sameWholeTable, WHOLE_TABLES } from "@/src/goals/lifePlanDiff"

export type Row = Record<string, unknown>

/** The rows of a table as they were before a change touched them: by row key, null when the row did not exist. */
export type BaseRows = Partial<Record<RowTable, Record<string, Row | null>>>

export interface Pending {
  changes: PlanChanges
  base: BaseRows
  /** For the two whole-replaced tables: their content before the change. */
  wholeBase: Partial<Record<RowTable, Row[]>>
}

const isWhole = (t: RowTable) => (WHOLE_TABLES as readonly RowTable[]).includes(t)
const tableRows = (rows: PlanRows | null, t: RowTable): Row[] => ((rows?.[t] ?? []) as unknown as Row[])

/** An account's rows with nothing in them. */
export function emptyRows(planId: string, userId: string): PlanRows {
  const rows: Record<string, unknown> = { plan_id: planId, user_id: userId, version: 0, seq: 0, updated_at: "" }
  for (const t of PLAN_ROW_KEYS) rows[t] = []
  return rows as unknown as PlanRows
}

/** The change that turns `before` into `after`, with the base of every row it names. `before` null: nothing is known to be there. */
export function pendingFromDiff(before: PlanRows | null, after: PlanRows): Pending {
  const changes = diffPlanRows(before, after)
  const base: BaseRows = {}
  const wholeBase: Pending["wholeBase"] = {}
  for (const t of PLAN_ROW_KEYS) {
    if (isWhole(t)) {
      if (changes.replace.includes(t) || (changes.upsert[t]?.length ?? 0) > 0) wholeBase[t] = tableRows(before, t)
      continue
    }
    const had = new Map(tableRows(before, t).map((r) => [rowKey(t, r), r]))
    const touched = [...(changes.upsert[t] ?? []), ...(changes.remove[t] ?? [])]
    if (touched.length === 0) continue
    base[t] = {}
    for (const r of touched) base[t]![rowKey(t, r)] = had.get(rowKey(t, r)) ?? null
  }
  return { changes, base, wholeBase }
}

/** True when the change writes, removes and replaces nothing (a bare `seq` bump does not count). */
export function isEmptyPending(p: Pending): boolean {
  return (
    Object.values(p.changes.upsert).every((r) => !r || r.length === 0) &&
    Object.values(p.changes.remove).every((r) => !r || r.length === 0) &&
    p.changes.replace.length === 0
  )
}

/**
 * `a` then `b` as one change. A row written twice is written once (the later); a row written then
 * removed is removed (or nothing, when it did not exist before `a`); a removed row written again is
 * written. The base of a row is its earliest.
 */
export function composePending(a: Pending, b: Pending): Pending {
  const changes: PlanChanges = {
    plan_id: b.changes.plan_id,
    plan: { ...a.changes.plan, ...b.changes.plan },
    upsert: {},
    remove: {},
    replace: [...new Set([...a.changes.replace, ...b.changes.replace])],
  }
  const base: BaseRows = {}
  const wholeBase: Pending["wholeBase"] = { ...b.wholeBase, ...a.wholeBase }

  for (const t of PLAN_ROW_KEYS) {
    const baseA = a.base[t] ?? {}
    const baseB = b.base[t] ?? {}
    if (isWhole(t)) {
      const up = b.changes.replace.includes(t) ? b.changes.upsert[t] : (b.changes.upsert[t] ?? a.changes.upsert[t])
      if (up && up.length > 0) changes.upsert[t] = up
      continue
    }
    const ups = new Map<string, Row>()
    const rms = new Map<string, Row>()
    const baseOf = new Map<string, Row | null>()
    for (const [k, v] of Object.entries(baseB)) baseOf.set(k, v)
    for (const [k, v] of Object.entries(baseA)) baseOf.set(k, v)
    for (const r of a.changes.upsert[t] ?? []) ups.set(rowKey(t, r), r)
    for (const r of a.changes.remove[t] ?? []) rms.set(rowKey(t, r), r)
    for (const r of b.changes.upsert[t] ?? []) {
      ups.set(rowKey(t, r), r)
      rms.delete(rowKey(t, r))
    }
    for (const r of b.changes.remove[t] ?? []) {
      ups.delete(rowKey(t, r))
      rms.set(rowKey(t, r), r)
    }
    // A row that did not exist before `a` and is removed in `b` was never on the account.
    for (const k of [...rms.keys()]) if (baseOf.get(k) === null) rms.delete(k)
    if (ups.size > 0) changes.upsert[t] = [...ups.values()]
    if (rms.size > 0) changes.remove[t] = [...rms.values()]
    const keys = new Set([...ups.keys(), ...rms.keys()])
    if (keys.size > 0) {
      base[t] = {}
      for (const k of keys) base[t]![k] = baseOf.get(k) ?? null
    }
  }
  return prunePending({ changes, base, wholeBase })
}

/** Drop what the base already says: a row written back to what it was, a whole table set to what it was. */
export function prunePending(p: Pending): Pending {
  const changes: PlanChanges = { ...p.changes, upsert: {}, remove: { ...p.changes.remove }, replace: [] }
  const base: BaseRows = {}
  for (const t of PLAN_ROW_KEYS) {
    if (isWhole(t)) {
      const mine = (p.changes.upsert[t] ?? []) as Row[]
      if (p.changes.replace.includes(t) || mine.length > 0) {
        const was = p.wholeBase[t]
        if (!was || !sameWholeTable(mine, was)) {
          changes.replace.push(t)
          if (mine.length > 0) changes.upsert[t] = mine
        }
      }
      continue
    }
    const b = p.base[t] ?? {}
    const kept = (p.changes.upsert[t] ?? []).filter((r) => {
      const was = b[rowKey(t, r)]
      return !(was && sameRow(r, was))
    })
    if (kept.length > 0) changes.upsert[t] = kept
    if ((changes.remove[t] ?? []).length === 0) delete changes.remove[t]
    const keys = new Set([...kept.map((r) => rowKey(t, r)), ...(changes.remove[t] ?? []).map((r) => rowKey(t, r))])
    if (keys.size > 0) {
      base[t] = {}
      for (const k of keys) base[t]![k] = b[k] ?? null
    }
  }
  const wholeBase: Pending["wholeBase"] = {}
  for (const t of changes.replace) if (p.wholeBase[t]) wholeBase[t] = p.wholeBase[t]
  return { changes, base, wholeBase }
}

/** The account's rows after `changes` land: what the server's function does, without its archiving. */
export function applyChanges(rows: PlanRows | null, changes: PlanChanges, userId = ""): PlanRows {
  const next = (rows ? { ...rows } : emptyRows(changes.plan_id, userId)) as unknown as Record<string, unknown>
  const owner = (rows?.user_id ?? userId) as string
  if (changes.plan.version !== undefined) next.version = changes.plan.version
  if (changes.plan.seq !== undefined) next.seq = Math.max(next.seq as number, changes.plan.seq)
  for (const t of PLAN_ROW_KEYS) {
    const ups = (changes.upsert[t] ?? []) as Row[]
    const rms = (changes.remove[t] ?? []) as Row[]
    if (ups.length === 0 && rms.length === 0 && !changes.replace.includes(t)) continue
    if (isWhole(t) && changes.replace.includes(t)) {
      next[t] = ups.map((r) => ({ ...r, user_id: owner }))
      continue
    }
    const map = new Map(tableRows(rows, t).map((r) => [rowKey(t, r), r]))
    for (const r of rms) map.delete(rowKey(t, r))
    for (const r of ups) {
      const key = rowKey(t, r)
      const was = map.get(key)
      map.set(key, was ? { ...was, ...r, user_id: was.user_id } : { ...r, user_id: owner })
    }
    next[t] = [...map.values()]
  }
  return next as unknown as PlanRows
}

export { rowKey, rowKeyColumns }
