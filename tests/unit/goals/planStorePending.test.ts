import { describe, it, expect } from "vitest"
import { applyChanges, composePending, isEmptyPending, pendingFromDiff, prunePending } from "@/src/goals/planStore/pending"
import { chooseMine, rebase } from "@/src/goals/planStore/reconcile"
import { planToRows, rowsToPlan } from "@/src/goals/lifePlanMapper"
import { newAccountPlan } from "@/src/goals/planStore"
import { addBigGoal, renameGoal, setPicture } from "@/src/goals/planSteps/planChanges"
import { uuid } from "../../support/fakePlanServer"
import type { NsPlan } from "@/src/goals/types"

const planId = uuid()
const userId = uuid()
const minted = new Map<string, string>()
const rowsOf = (plan: NsPlan) => planToRows(plan, { planId, userId, idFor: (l) => minted.get(l) ?? minted.set(l, uuid()).get(l)! })
const start = rowsOf(newAccountPlan())

describe("pending changes", () => {
  it("applying a change to the rows gives the rows of the edited plan", () => {
    const next = addBigGoal(rowsToPlan(start)!, "A goal")
    const part = pendingFromDiff(start, rowsOf(next))
    const rows = applyChanges(start, part.changes, userId)
    expect(rowsToPlan(rows)?.goals.map((g) => g.title)).toEqual(["A goal"])
  })

  it("a part added then removed before anything was sent is nothing", () => {
    const p1 = rowsToPlan(start)!
    const withGoal = addBigGoal(p1, "Fleeting")
    const a = pendingFromDiff(start, rowsOf(withGoal))
    const gone = { ...withGoal, goals: [], answers: p1.answers }
    const b = pendingFromDiff(applyChanges(start, a.changes, userId), rowsOf(gone))
    const both = composePending(a, b)
    expect(isEmptyPending(both)).toBe(true)
  })

  it("a part removed then added again is written, not removed", () => {
    const withGoal = addBigGoal(rowsToPlan(start)!, "Kept")
    const base = applyChanges(start, pendingFromDiff(start, rowsOf(withGoal)).changes, userId)
    const removed = pendingFromDiff(base, rowsOf({ ...withGoal, goals: [] }))
    expect(Object.keys(removed.changes.remove)).toContain("goals")
    const again = pendingFromDiff(applyChanges(base, removed.changes, userId), rowsOf(withGoal))
    const both = composePending(removed, again)
    expect(both.changes.remove.goals ?? []).toHaveLength(0)
    expect(isEmptyPending(both)).toBe(true)
  })

  it("an edit written back to what it was is pruned, and the earliest base is kept", () => {
    const base = rowsOf(newAccountPlan())
    const edited = setPicture(rowsToPlan(base)!, "Changed", "2026-11-18")
    const a = pendingFromDiff(base, rowsOf(edited))
    const back = pendingFromDiff(applyChanges(base, a.changes, userId), rowsOf(rowsToPlan(base)!))
    const both = composePending(a, back)
    expect(isEmptyPending(prunePending(both))).toBe(true)
  })
})

describe("rebasing onto the account", () => {
  const seed = () => {
    const withGoal = addBigGoal(rowsToPlan(start)!, "Original")
    const rows = applyChanges(start, pendingFromDiff(start, rowsOf(withGoal)).changes, userId)
    return { plan: rowsToPlan(rows)!, rows }
  }

  it("a row nobody else touched is kept, whatever else the account changed", () => {
    const { plan, rows } = seed()
    const mine = pendingFromDiff(rows, rowsOf(setPicture(plan, "Mine", "2026-11-18")))
    const theirsPlan = addBigGoal(plan, "Theirs")
    const fresh = applyChanges(rows, pendingFromDiff(rows, rowsOf(theirsPlan)).changes, userId)
    const out = rebase(mine, fresh)
    expect(out.conflicts).toEqual([])
    expect(Object.keys(out.keep.changes.upsert)).toContain("north_stars")
  })

  it("a row the account already holds as mine is dropped", () => {
    const { plan, rows } = seed()
    const edit = pendingFromDiff(rows, rowsOf(setPicture(plan, "Same", "2026-11-18")))
    const fresh = applyChanges(rows, edit.changes, userId)
    const out = rebase(edit, fresh)
    expect(isEmptyPending(out.keep)).toBe(true)
    expect(out.conflicts).toEqual([])
  })

  it("the same row edited on both sides is a conflict, and chooseMine sends it", () => {
    const { plan, rows } = seed()
    const id = plan.goals[0].id
    const mine = pendingFromDiff(rows, rowsOf(renameGoal(plan, id, "Mine")))
    const fresh = applyChanges(rows, pendingFromDiff(rows, rowsOf(renameGoal(plan, id, "Theirs"))).changes, userId)
    const out = rebase(mine, fresh)
    expect(out.conflicts).toHaveLength(1)
    expect(out.conflicts[0].what).toBe("Mine")
    expect(isEmptyPending(out.keep)).toBe(true)
    const forced = chooseMine(out, null, fresh)
    expect(forced.changes.upsert.goals).toHaveLength(1)
    expect((forced.changes.upsert.goals![0] as { title: string }).title).toBe("Mine")
  })

  it("a row removed on both sides needs nothing; removed by me and edited by them is a conflict", () => {
    const { plan, rows } = seed()
    const id = plan.goals[0].id
    const mineRemoved = pendingFromDiff(rows, rowsOf({ ...plan, goals: [] }))
    const bothGone = applyChanges(rows, pendingFromDiff(rows, rowsOf({ ...plan, goals: [] })).changes, userId)
    expect(rebase(mineRemoved, bothGone).conflicts).toEqual([])
    const theirsEdited = applyChanges(rows, pendingFromDiff(rows, rowsOf(renameGoal(plan, id, "Edited"))).changes, userId)
    const out = rebase(mineRemoved, theirsEdited)
    expect(out.conflicts.some((c) => c.mine === "removed" && c.theirs === "edited")).toBe(true)
  })

  it("a new part whose local id the account already uses keeps its row and takes a fresh local id", () => {
    const { plan, rows } = seed()
    const mineNew = addBigGoal(plan, "Minted on this device")
    const part = pendingFromDiff(rows, rowsOf(mineNew))
    // Another device minted the same local id for a different part.
    const newNode = (part.changes.upsert.nodes as Array<{ id: string; local_id: string; kind: string }>).find((n) => n.kind === "goal")!
    const theirs = { ...rows, nodes: [...rows.nodes, { ...rows.nodes[0], id: uuid(), kind: "goal", local_id: newNode.local_id }] } as typeof rows
    const out = rebase(part, theirs)
    expect(out.conflicts).toEqual([])
    const sent = (out.keep.changes.upsert.nodes as Array<{ id: string; local_id: string }>).find((n) => n.id === newNode.id)!
    expect(sent.local_id).not.toBe(newNode.local_id)
    expect(sent.local_id.startsWith(newNode.local_id)).toBe(true)
  })
})
