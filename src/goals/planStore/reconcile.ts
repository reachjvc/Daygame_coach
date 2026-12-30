/**
 * REBASING PENDING CHANGES ONTO WHAT THE ACCOUNT HOLDS NOW.
 *
 * Three copies of every row the change touches: the BASE (what it was when the change began), MINE
 * (what the change makes it) and THEIRS (what the account holds now). Row by row:
 *
 *   - theirs already says what mine says: nothing to send;
 *   - theirs is still the base: nobody else touched it, send mine;
 *   - anything else: both sides changed the same row, and only a person may choose.
 *
 * A changed row elsewhere in the plan is not a conflict, whatever the other side did. Pure.
 */

import { PLAN_ROW_KEYS, type PlanChanges, type PlanRows, type RowTable } from "@/src/db/lifePlanTypes"
import { rowKey, sameRow, sameWholeTable, WHOLE_TABLES } from "@/src/goals/lifePlanDiff"
import type { BaseRows, Pending, Row } from "./pending"

export interface PlanConflict {
  table: RowTable
  /** The part, in words a person knows: its title, name or text, cut short. */
  what: string
  mine: "edited" | "removed"
  theirs: "edited" | "removed"
}

export interface Rebased {
  /** What can be sent now: the changes nobody else touched, with their base set to what the account holds. */
  keep: Pending
  /** The changes both sides made; sent only if the person keeps theirs-or-mine as "mine". */
  forced: Pending
  conflicts: PlanConflict[]
  /** For the tables sent whole: which pieces of them `forced` holds (a piece named here with no rows was removed). */
  forcedPieces: Partial<Record<RowTable, string[]>>
}

/**
 * THE PIECES OF A TABLE THAT IS SENT WHOLE. Each answer is its own piece; values are ordered lists, so a piece is one
 * list (a goal's, an area's, the chosen ones). Two devices that wrote different answers both keep theirs.
 */
const pieceOf = (t: RowTable, r: Row): string =>
  t === "answers" ? `${String(r.kind)}|${String(r.prompt_id)}` : `${String(r.scope)}|${String(r.area_id ?? "")}|${String(r.goal_id ?? "")}`

function pieces(t: RowTable, rows: Row[]): Map<string, Row[]> {
  const out = new Map<string, Row[]>()
  for (const r of rows) out.set(pieceOf(t, r), [...(out.get(pieceOf(t, r)) ?? []), r])
  return out
}

const isWhole = (t: RowTable) => (WHOLE_TABLES as readonly RowTable[]).includes(t)

function describe(row: Row | null | undefined, fallback: RowTable): string {
  for (const col of ["title", "label", "text", "sentence", "name", "value", "what", "old", "body", "prompt_id"]) {
    const v = row?.[col]
    if (typeof v === "string" && v.trim()) return v.length > 60 ? `${v.slice(0, 57)}...` : v
  }
  return fallback.replace(/_/g, " ")
}

function empty(planId: string, plan: PlanChanges["plan"]): Pending {
  return { changes: { plan_id: planId, plan, upsert: {}, remove: {}, replace: [] }, base: {}, wholeBase: {} }
}

export function rebase(pending: Pending, fresh: PlanRows): Rebased {
  const planId = pending.changes.plan_id
  const keep = empty(planId, pending.changes.plan)
  const forced = empty(planId, {})
  const conflicts: PlanConflict[] = []
  const forcedPieces: Rebased["forcedPieces"] = {}
  const hold = (into: Pending, t: RowTable, op: "upsert" | "remove", row: Row, was: Row | null) => {
    ;((into.changes[op] as Record<string, Row[]>)[t] ??= []).push(row)
    ;((into.base as Record<string, Record<string, Row | null>>)[t] ??= {})[rowKey(t, row)] = was
  }

  // Local ids the account already uses. A NEW part of mine with one of them was minted at the same counter on another
  // device: it keeps its own row and takes a fresh local id, instead of wedging every save behind a unique key.
  const takenLocal = new Set(fresh.nodes.map((n) => n.local_id))

  for (const t of PLAN_ROW_KEYS) {
    const theirsRows = (fresh[t] ?? []) as unknown as Row[]

    if (isWhole(t)) {
      const touched = pending.changes.replace.includes(t) || (pending.changes.upsert[t]?.length ?? 0) > 0
      if (!touched) continue
      const mine = (pending.changes.upsert[t] ?? []) as Row[]
      const base = pending.wholeBase[t] ?? []
      if (sameWholeTable(mine, theirsRows)) continue
      const [m, b, th] = [pieces(t, mine), pieces(t, base), pieces(t, theirsRows)]
      const put = (into: Pending, rows: Row[]) => {
        into.changes.replace.push(t)
        if (rows.length > 0) into.changes.upsert[t] = rows as never
        into.wholeBase[t] = theirsRows
      }
      const merged = new Map(th)
      const both: string[] = []
      for (const k of new Set([...m.keys(), ...b.keys()])) {
        const [x, was, now] = [m.get(k) ?? [], b.get(k) ?? [], th.get(k) ?? []]
        if (sameWholeTable(x, was) || sameWholeTable(x, now)) continue
        if (sameWholeTable(was, now)) merged.set(k, x)
        else both.push(k)
      }
      const kept = [...merged.values()].flat()
      if (!sameWholeTable(kept, theirsRows)) put(keep, kept)
      if (both.length > 0) {
        put(forced, both.flatMap((k) => m.get(k) ?? []))
        forcedPieces[t] = both
        for (const k of both) {
          const [x, now] = [m.get(k), th.get(k)]
          conflicts.push({ table: t, what: describe((x ?? now)?.[0], t), mine: x ? "edited" : "removed", theirs: now ? "edited" : "removed" })
        }
      }
      continue
    }

    const theirs = new Map(theirsRows.map((r) => [rowKey(t, r), r]))
    const base: BaseRows[RowTable] = pending.base[t] ?? {}

    for (const r of (pending.changes.upsert[t] ?? []) as Row[]) {
      const k = rowKey(t, r)
      const now = theirs.get(k) ?? null
      const was = base[k] ?? null
      if (now && sameRow(r, now)) continue
      if (now === null ? was === null : !!was && sameRow(was, now)) {
        if (t === "nodes" && was === null && takenLocal.has(String(r.local_id))) {
          const fresher = `${String(r.local_id).slice(0, 60)}_${Math.floor(Math.random() * 36 ** 4).toString(36).padStart(4, "0")}`
          takenLocal.add(fresher)
          hold(keep, t, "upsert", { ...r, local_id: fresher }, now)
          continue
        }
        hold(keep, t, "upsert", r, now)
      } else {
        hold(forced, t, "upsert", r, now)
        conflicts.push({ table: t, what: describe(r, t), mine: "edited", theirs: now ? "edited" : "removed" })
      }
    }

    for (const r of (pending.changes.remove[t] ?? []) as Row[]) {
      const k = rowKey(t, r)
      const now = theirs.get(k) ?? null
      const was = base[k] ?? null
      if (now === null) continue
      if (was && sameRow(was, now)) {
        hold(keep, t, "remove", r, now)
      } else {
        hold(forced, t, "remove", r, now)
        conflicts.push({ table: t, what: describe(now, t), mine: "removed", theirs: "edited" })
      }
    }
  }
  return { keep, forced, conflicts, forcedPieces }
}

/** Only the part of `r` that both sides changed: for laying it on a plan that already took the rest. */
export function onlyForced(r: Rebased): Rebased {
  return { ...r, keep: empty(r.keep.changes.plan_id, {}) }
}

/**
 * `keep` plus, when the person chose "mine", the rows both sides changed. When the other side REMOVED a part that this
 * side edited, the whole part is written back: its node, its row and everything that hangs off it (checkpoints, links,
 * steps...), not just the one edited row.
 */
export function chooseMine(r: Rebased, mine: PlanRows | null, theirs: PlanRows): Pending {
  const out: Pending = { changes: { ...r.keep.changes, plan: { ...r.keep.changes.plan }, upsert: { ...r.keep.changes.upsert }, remove: { ...r.keep.changes.remove }, replace: [...r.keep.changes.replace] }, base: { ...r.keep.base }, wholeBase: { ...r.keep.wholeBase } }
  const put = (t: RowTable, row: Row, was: Row | null) => {
    const list = ((out.changes.upsert[t] ??= []) as Row[])
    if (list.some((x) => rowKey(t, x) === rowKey(t, row))) return
    list.push(row)
    ;(out.base[t] ??= {})[rowKey(t, row)] = was
  }
  for (const t of PLAN_ROW_KEYS) {
    for (const op of ["upsert", "remove"] as const) {
      const rows = (r.forced.changes[op][t] ?? []) as Row[]
      if (rows.length === 0) continue
      for (const row of rows) {
        if (op === "upsert") put(t, row, r.forced.base[t]?.[rowKey(t, row)] ?? null)
        else {
          ;((out.changes.remove[t] ??= []) as Row[]).push(row)
          ;(out.base[t] ??= {})[rowKey(t, row)] = r.forced.base[t]?.[rowKey(t, row)] ?? null
        }
      }
    }
  }
  // Parts the other side removed: write the whole part back.
  if (mine) {
    const roots = new Set<string>()
    for (const t of PLAN_ROW_KEYS) {
      if (isWhole(t)) continue
      for (const row of (r.forced.changes.upsert[t] ?? []) as Row[]) {
        if (r.forced.base[t]?.[rowKey(t, row)] === null && typeof row.id === "string") roots.add(row.id)
      }
    }
    if (roots.size > 0) {
      const ids = new Set(roots)
      const picked = new Map<string, { t: RowTable; row: Row }>()
      for (let grew = true; grew; ) {
        grew = false
        for (const t of PLAN_ROW_KEYS) {
          if (isWhole(t)) continue
          for (const row of (mine[t] ?? []) as unknown as Row[]) {
            const key = `${t}|${rowKey(t, row)}`
            if (picked.has(key)) continue
            const mentions = Object.entries(row).some(([c, v]) => c !== "user_id" && c !== "plan_id" && typeof v === "string" && ids.has(v))
            if (!mentions) continue
            picked.set(key, { t, row })
            if (typeof row.id === "string" && !ids.has(row.id)) {
              ids.add(row.id)
              grew = true
            }
          }
        }
      }
      const theirsBy = (t: RowTable) => new Map(((theirs[t] ?? []) as unknown as Row[]).map((x) => [rowKey(t, x), x]))
      for (const { t, row } of picked.values()) {
        const there = theirsBy(t).get(rowKey(t, row)) ?? null
        if (there && sameRow(row, there)) continue
        put(t, row, there)
      }
    }
  }
  // A table sent whole: the pieces both sides changed, over the rest of it as it stands.
  for (const t of r.forced.changes.replace) {
    const mineOnly = new Set(r.forcedPieces[t] ?? [])
    const now = (out.changes.replace.includes(t) ? out.changes.upsert[t] : theirs[t]) ?? []
    const rows = [...(now as unknown as Row[]).filter((x) => !mineOnly.has(pieceOf(t, x))), ...((r.forced.changes.upsert[t] ?? []) as Row[])]
    if (!out.changes.replace.includes(t)) out.changes.replace.push(t)
    if (rows.length > 0) out.changes.upsert[t] = rows as never
    else delete out.changes.upsert[t]
    out.wholeBase[t] = (theirs[t] ?? []) as unknown as Row[]
  }
  return out
}
