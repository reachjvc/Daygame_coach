// @vitest-environment jsdom
/**
 * WHAT /plan HAD NOT SENT comes back on the next load, on top of what the account holds by then (`src/goals/planUnsent.ts`).
 */
import { afterEach, describe, expect, it } from "vitest"
import { randomUUID } from "node:crypto"
import { fullPlan } from "@/tests/support/fullLifePlan"
import { planToRows, rowsToPlan } from "@/src/goals/lifePlanMapper"
import { addGoal, removeGoal, setAnswer, updateGoal } from "@/src/goals/northStarService"
import { emptyDayRecord, type DayRecord } from "@/src/goals/lifePlanDayService"
import { afterLanded, layUnsent, layUnsentDays, openUnsent, takeMine, type UnsentNote } from "@/src/goals/planUnsent"
import type { NsPlan } from "@/src/goals/types"

afterEach(() => window.localStorage.clear())

const ids = new Map<string, string>()
const rows = (p: NsPlan) => planToRows(p, { planId: "p", userId: "u", idFor: (l) => ids.get(l) ?? ids.set(l, randomUUID()).get(l)! })
const note = (base: NsPlan, plan: NsPlan, at = 1): UnsentNote => ({ planId: "p", at, base, baseDays: emptyDayRecord(), plan })
const lay = (notes: UnsentNote[], account: NsPlan) => {
  const out = layUnsent(notes, rows(account), randomUUID)
  return { ...out, plan: rowsToPlan(out.rows)! }
}
const base = fullPlan()
const [g1, g2] = base.goals

describe("laying unsent changes on the account's plan", () => {
  it("keeps this browser's edit and the other device's edit of another goal", () => {
    const out = lay([note(base, updateGoal(base, g1.id, { title: "Typed here" }))], updateGoal(base, g2.id, { title: "Typed there" }))
    expect(out.plan.goals.map((g) => g.title)).toEqual(["Typed here", "Typed there"])
    expect(out.conflicts).toEqual([])
  })

  it("asks when both changed the same goal, shows the account's meanwhile, and takes mine when picked", () => {
    const out = lay([note(base, updateGoal(base, g1.id, { title: "Typed here" }))], updateGoal(base, g1.id, { title: "Typed there" }))
    expect(out.plan.goals[0].title).toBe("Typed there")
    expect(out.conflicts[0].conflicts[0].what).toBe("Typed here")
    expect(rowsToPlan(takeMine(out.conflicts, out.rows))!.goals[0].title).toBe("Typed here")
  })

  it("lays an edit the account already holds as nothing", () => {
    const edited = updateGoal(base, g1.id, { title: "Landed" })
    const out = lay([note(base, edited)], edited)
    expect(out.conflicts).toEqual([])
    expect(out.rows).toEqual(rows(edited))
  })

  it("keeps both goals when two devices added one under the same number", () => {
    const area = base.areas[0].id
    const out = lay([note(base, addGoal(base, area, "Added here"))], addGoal(base, area, "Added there"))
    expect(out.plan.goals.map((g) => g.title)).toEqual(expect.arrayContaining(["Added here", "Added there"]))
    expect(out.conflicts).toEqual([])
  })

  it("writes a whole goal back when mine is picked and the other device removed it", () => {
    const out = lay([note(base, updateGoal(base, g1.id, { title: "Still mine" }))], removeGoal(base, g1.id))
    expect(out.conflicts).toHaveLength(1)
    const back = rowsToPlan(takeMine(out.conflicts, out.rows))!.goals.find((g) => g.title === "Still mine")
    expect(back?.checkpoints.length).toBe(g1.checkpoints.length)
  })

  it("lays several closed pages in the order they were written", () => {
    const one = updateGoal(base, g1.id, { title: "First" })
    const two = updateGoal(one, g1.id, { title: "Second" })
    expect(lay([note(one, two, 2), note(base, one, 1)], base).plan.goals[0].title).toBe("Second")
  })

  it("does not ask about a save that landed without its reply", () => {
    const sent = updateGoal(base, g1.id, { title: "Sent" })
    const mine: UnsentNote = { ...note(base, sent), sent: [{ changeId: "c0", plan: base }, { changeId: "c1", plan: sent }] }
    const later = updateGoal(base, g1.id, { title: "Changed on the phone after" })
    expect(lay(afterLanded([mine], ["c1"]), later)).toMatchObject({ conflicts: [] })
    expect(lay(afterLanded([mine], ["c1"]), later).plan.goals[0].title).toBe("Changed on the phone after")
  })

  it("puts an unsent tick back without touching the account's other days", () => {
    const step = base.routines[0].steps[0].id
    const mine = note(base, { ...base, logged: { "2026-12-30": [step] } })
    const account = { ...emptyDayRecord(), notes: { "2026-12-29": "kept" } }
    expect(layUnsentDays([mine], account).record).toMatchObject({ logged: { "2026-12-30": [step] }, notes: { "2026-12-29": "kept" } })
  })
})

describe("answers and the rest of the plan", () => {
  const withAnswer = (p: NsPlan, id: string, body: string): NsPlan => setAnswer(p, id, body)

  it("keeps an answer written here and another one written on another device", () => {
    const out = lay([note(base, withAnswer(base, "start:probe-a", "Here"))], withAnswer(base, "start:probe-b", "There"))
    expect(out.conflicts).toEqual([])
    expect(out.plan.answers).toMatchObject({ "start:probe-a": "Here", "start:probe-b": "There" })
  })

  it("asks about the one answer both wrote, by its own words", () => {
    const out = lay([note(base, withAnswer(base, "start:probe-a", "Here"))], withAnswer(base, "start:probe-a", "There"))
    expect(out.conflicts[0].conflicts.map((c) => c.what)).toEqual(["Here"])
    expect(rowsToPlan(takeMine(out.conflicts, out.rows))!.answers["start:probe-a"]).toBe("Here")
  })

  it("taking mine leaves what was typed after the question was shown", () => {
    const mine = withAnswer(updateGoal(updateGoal(base, g1.id, { title: "Mine" }), g2.id, { title: "Old note" }), "start:probe-a", "Here")
    const out = lay([note(base, mine)], updateGoal(base, g1.id, { title: "Theirs" }))
    const since = withAnswer(updateGoal(out.plan, g2.id, { title: "Typed since" }), "start:probe-b", "Typed since")
    const settled = rowsToPlan(takeMine(out.conflicts, planToRows(since, { planId: "p", userId: "u", idFor: (l) => out.rows.nodes.find((n) => n.local_id === l)?.id ?? randomUUID() })))!
    expect(settled.goals.map((g) => g.title)).toEqual(["Mine", "Typed since"])
    expect(settled.answers).toMatchObject({ "start:probe-a": "Here", "start:probe-b": "Typed since" })
  })
})

describe("day edits another device wrote over", () => {
  const D = "2026-12-30"
  const days = (over: Partial<DayRecord>): DayRecord => ({ ...emptyDayRecord(), ...over })
  const day = (from: DayRecord, to: Partial<DayRecord>): UnsentNote => ({ ...note(base, { ...base, ...from, ...to } as NsPlan), baseDays: from })

  it("keeps both journal texts", () => {
    const out = layUnsentDays([day(days({ journal: { [D]: { q: "Start" } } }), { journal: { [D]: { q: "From the phone" } } })], days({ journal: { [D]: { q: "From the laptop" } } }))
    expect(out.record.journal[D].q).toBe("From the laptop\n\nFrom the phone")
  })

  it("does not repeat a text the other device wrote on from", () => {
    const out = layUnsentDays([day(days({}), { notes: { [D]: "I ran" } })], days({ notes: { [D]: "I ran today" } }))
    expect(out.record.notes[D]).toBe("I ran today")
  })

  it("never clears words another device wrote", () => {
    const out = layUnsentDays([day(days({ notes: { [D]: "Old" } }), { notes: {} })], days({ notes: { [D]: "New" } }))
    expect(out.record.notes[D]).toBe("New")
  })

  it("asks about a number both wrote differently, and shows the account's", () => {
    const area = base.areas[0].id
    const out = layUnsentDays([day(days({}), { daily: { [D]: { [area]: 4 } } })], days({ daily: { [D]: { [area]: 7 } } }))
    expect(out.record.daily[D][area]).toBe(7)
    expect(out.clashes).toEqual([{ date: D, ratings: { [area]: 4 } }])
  })
})

describe("the note in this browser", () => {
  const change = { planId: "p", base, baseDays: emptyDayRecord(), plan: updateGoal(base, g1.id, { title: "Unsent" }) }

  it("is found by the next page of the same account, and by no other account's", async () => {
    openUnsent("a", "one").keep(change)
    expect((await openUnsent("a", "two").takeOver()).notes[0].plan.goals[0].title).toBe("Unsent")
    expect((await openUnsent("b", "two").takeOver()).notes).toEqual([])
  })

  it("keeps the day half when only the plan half has landed", async () => {
    const D = "2026-12-30"
    openUnsent("a", "one").keep({ ...change, plan: { ...change.plan, notes: { [D]: "Not sent" } } })
    const next = openUnsent("a", "two")
    const { keys } = await next.takeOver()
    expect(next.landed(keys, "plan")).toEqual(keys)
    const [left] = (await openUnsent("a", "three").takeOver()).notes
    expect(lay([left], base).rows).toEqual(rows(base))
    expect(layUnsentDays([left], emptyDayRecord()).record.notes[D]).toBe("Not sent")
    expect(next.landed(keys, "days")).toEqual([])
  })

  it("is gone once the account has accepted everything", async () => {
    const page = openUnsent("a", "one")
    page.keep(change)
    page.clear()
    expect((await openUnsent("a", "two").takeOver()).notes).toEqual([])
  })
})
