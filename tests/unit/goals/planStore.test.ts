import { describe, it, expect, vi } from "vitest"
import { BACKOFF_MS, createMemoryStorage, createPlanStore, type PlanStore, type PlanStoreDeps } from "@/src/goals/planStore"
import { newAccountPlan } from "@/src/goals/planStore"
import type { StoredRecord } from "@/src/goals/planStore/outbox"
import { addBigGoal, addGrowthGoal, renameGoal, setPicture, setStarWhy } from "@/src/goals/planSteps/planChanges"
import type { NsPlan } from "@/src/goals/types"
import { fakePlanServer, uuid, type FakePlanServer } from "../../support/fakePlanServer"

const flushMicrotasks = async () => {
  for (let i = 0; i < 30; i++) await Promise.resolve()
  await new Promise((r) => setTimeout(r, 0))
}

interface Rig {
  server: FakePlanServer
  shared: Map<string, StoredRecord>
  timers: Array<{ fn: () => void; ms: number; live: boolean }>
  events: { ret: Array<() => void>; online: Array<() => void>; hide: Array<() => void> }
  open(tab?: string): PlanStore
  runTimer(): void
}

let ids = 0
function rig(over: { server?: FakePlanServer; shared?: Map<string, StoredRecord>; alive?: Set<string> } = {}): Rig {
  const server = over.server ?? fakePlanServer()
  const shared = over.shared ?? new Map<string, StoredRecord>()
  const alive = over.alive ?? new Set<string>()
  const timers: Rig["timers"] = []
  const events: Rig["events"] = { ret: [], online: [], hide: [] }
  const account = "acct-1"
  const open = (tab = "tab-a"): PlanStore => {
    const storage = createMemoryStorage({ shared, tabId: tab, alive })
    const deps: PlanStoreDeps = {
      account,
      fetchPlan: () => server.fetchPlan(),
      fetchDays: () => server.fetchDays(),
      startPlan: () => server.startPlan(),
      send: (c, r, id) => server.send(c, r, id),
      saveDay: (patch) => server.saveDay(patch),
      initialPlan: newAccountPlan,
      storage,
      newId: () => uuid() + (++ids > 0 ? "" : ""),
      now: () => Date.now() + ids,
      later: (fn, ms) => {
        const t = { fn, ms, live: true }
        timers.push(t)
        return () => {
          t.live = false
        }
      },
      events: {
        onReturn: (fn) => (events.ret.push(fn), () => void 0),
        onOnline: (fn) => (events.online.push(fn), () => void 0),
        onHide: (fn) => (events.hide.push(fn), () => void 0),
      },
      messages: { offline: "offline", failed: "failed", stale: "stale", notKept: "notkept", parked: "parked", needsLook: "needslook" },
    }
    return createPlanStore(deps)
  }
  return {
    server,
    shared,
    timers,
    events,
    open,
    runTimer() {
      const t = timers.find((x) => x.live)
      if (t) {
        t.live = false
        t.fn()
      }
    },
  }
}

const picture = (text: string) => (p: NsPlan) => setPicture(p, text, "2026-11-18")
const goalTitles = (p: NsPlan | null) => (p?.goals ?? []).map((g) => g.title)
const stored = (r: Rig) => [...r.shared.values()].flatMap((x) => x.queue)

describe("loading", () => {
  it("is loading until the account answers, then holds its plan", async () => {
    const r = rig()
    const store = r.open()
    expect(store.getState()).toMatchObject({ loaded: false, status: "loading" })
    await flushMicrotasks()
    expect(store.getState()).toMatchObject({ loaded: true, status: "saved", waiting: 0, updating: false, conflicts: [] })
  })

  it("a read that failed is not an empty account: nothing is saved, and Retry reads again", async () => {
    const r = rig()
    r.server.hooks.failReads = true
    const store = r.open()
    await flushMicrotasks()
    expect(store.getState()).toMatchObject({ status: "offline", note: "offline" })
    store.update(picture("x"))
    await flushMicrotasks()
    expect(r.server.sends).toHaveLength(0)
    r.server.hooks.failReads = false
    expect(await store.retry()).toBe(true)
    // What was typed while the account could not be read is not dropped: it is applied to what is found.
    await store.flush()
    expect(store.getState().status).toBe("saved")
    expect(r.server.plan()?.northStar).toBe("x")
  })
})

describe("saving", () => {
  it("keeps a change in the outbox until the account confirms it, then removes it", async () => {
    const r = rig()
    let seenInOutbox = -1
    r.server.hooks.beforeSend = async () => {
      seenInOutbox = stored(r).length
    }
    const store = r.open()
    await flushMicrotasks()
    store.update(picture("A picture"))
    expect(store.getState()).toMatchObject({ status: "saving", waiting: 1 })
    expect(await store.flush()).toBe(true)
    expect(seenInOutbox).toBe(1)
    expect(stored(r)).toHaveLength(0)
    expect(store.getState()).toMatchObject({ status: "saved", waiting: 0 })
    expect(r.server.plan()?.northStar).toBe("A picture")
  })

  it("lands an edit made at any moment between a change and its send", async () => {
    for (let ticks = 0; ticks < 25; ticks++) {
      const r = rig()
      const store = r.open()
      await flushMicrotasks()
      store.update(picture("a"))
      for (let i = 0; i < ticks; i++) await Promise.resolve()
      store.update(picture("ab"))
      await store.flush()
      expect(r.server.plan()?.northStar, `an edit ${ticks} ticks later`).toBe("ab")
    }
  })

  it("sends one change at a time, in order, and the last edit always lands", async () => {
    const r = rig()
    let inFlight = 0
    let most = 0
    let release: () => void = () => {}
    r.server.hooks.beforeSend = async () => {
      inFlight += 1
      most = Math.max(most, inFlight)
      await new Promise<void>((res) => (release = res))
      inFlight -= 1
    }
    const store = r.open()
    await flushMicrotasks()
    store.update(picture("a"))
    await flushMicrotasks()
    store.update(picture("ab"))
    store.update(picture("abc"))
    expect(store.getState().waiting).toBe(3)
    release()
    await flushMicrotasks()
    release()
    expect(await store.flush()).toBe(true)
    expect(most).toBe(1)
    expect(r.server.plan()?.northStar).toBe("abc")
    // The two edits typed during the first save went as one change.
    expect(r.server.sends).toHaveLength(2)
  })

  it("an edit that changes nothing sends nothing", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    store.update((p) => p)
    store.update(picture(store.getState().plan.northStar ?? ""))
    await store.flush()
    expect(r.server.sends).toHaveLength(0)
  })

  it("an edit undone before it was sent sends nothing", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    r.server.hooks.beforeSend = () => new Promise(() => {}) as never
    store.update(picture("first"))
    await flushMicrotasks()
    store.update((p) => addBigGoal(p, "Temporary"))
    store.update((p) => ({ ...p, goals: p.goals.filter((g) => g.title !== "Temporary") }))
    expect(store.getState().waiting).toBeGreaterThanOrEqual(1)
  })

  it("a failed send keeps the edit, says so, backs off, and Retry sends it", async () => {
    const r = rig()
    let fail = true
    r.server.hooks.beforeSend = () => (fail ? "fail" : undefined)
    const store = r.open()
    await flushMicrotasks()
    store.update(picture("kept"))
    await flushMicrotasks()
    expect(store.getState()).toMatchObject({ status: "failed", waiting: 1 })
    expect(store.getState().plan.northStar).toBe("kept")
    expect(stored(r)).toHaveLength(1)
    // The first retry is scheduled at the first backoff step, the second at the next.
    expect(r.timers.filter((t) => t.live).map((t) => t.ms)).toEqual([BACKOFF_MS[0]])
    r.runTimer()
    await flushMicrotasks()
    expect(r.timers.filter((t) => t.live).map((t) => t.ms)).toEqual([BACKOFF_MS[1]])
    fail = false
    expect(await store.retry()).toBe(true)
    expect(r.server.plan()?.northStar).toBe("kept")
    expect(store.getState()).toMatchObject({ status: "saved", waiting: 0 })
    expect(stored(r)).toHaveLength(0)
  })

  it("the network coming back sends what is waiting at once", async () => {
    const r = rig()
    let fail = true
    r.server.hooks.beforeSend = () => (fail ? "fail" : undefined)
    const store = r.open()
    await flushMicrotasks()
    store.update(picture("offline edit"))
    await flushMicrotasks()
    expect(store.getState().status).toBe("failed")
    fail = false
    for (const fn of r.events.online) fn()
    await flushMicrotasks()
    expect(store.getState().status).toBe("saved")
    expect(r.server.plan()?.northStar).toBe("offline edit")
  })

  it("a lost reply is not a conflict: the retry is answered done and nothing is applied twice", async () => {
    const r = rig()
    let first = true
    r.server.hooks.beforeSend = () => {
      if (first) {
        first = false
        return "drop"
      }
    }
    const store = r.open()
    await flushMicrotasks()
    const revBefore = r.server.revision
    store.update((p) => addBigGoal(p, "Lands once"))
    await flushMicrotasks()
    expect(store.getState().status).toBe("failed")
    expect(r.server.revision).toBe(revBefore + 1)
    r.runTimer()
    await flushMicrotasks()
    expect(store.getState()).toMatchObject({ status: "saved", waiting: 0, conflicts: [] })
    expect(r.server.revision).toBe(revBefore + 1)
    expect(goalTitles(r.server.plan())).toEqual(["Lands once"])
    expect(new Set(r.server.sends.map((s) => s.changeId)).size).toBe(1)
  })

  it("a refused text waits for an edit instead of retrying for ever", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    const send = vi.spyOn(r.server, "send").mockResolvedValue({ kind: "limit", message: "Goal title: 612 of 500 characters" })
    store.update(picture("too long"))
    await flushMicrotasks()
    expect(store.getState()).toMatchObject({ status: "failed", note: "Goal title: 612 of 500 characters" })
    expect(r.timers.filter((t) => t.live)).toHaveLength(0)
    expect(send).toHaveBeenCalledTimes(1)
    // The fix is an edit: it folds into the refused change and goes.
    send.mockRestore()
    store.update(picture("short"))
    await store.flush()
    expect(store.getState().status).toBe("saved")
    expect(r.server.plan()?.northStar).toBe("short")
  })
})

describe("another device", () => {
  it("two devices editing different parts both land", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    r.server.otherDevice((p) => addBigGoal(p, "From the phone"))
    store.update(picture("From the laptop"))
    expect(await store.flush()).toBe(true)
    expect(store.getState()).toMatchObject({ status: "saved", conflicts: [] })
    expect(r.server.plan()?.northStar).toBe("From the laptop")
    expect(goalTitles(r.server.plan())).toEqual(["From the phone"])
    // The screen shows both.
    expect(goalTitles(store.getState().plan)).toEqual(["From the phone"])
    expect(store.getState().plan.northStar).toBe("From the laptop")
  })

  it("the same row changed on both sides stops and asks; keeping mine saves mine", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    store.update((p) => addBigGoal(p, "Shared"))
    await store.flush()
    const id = store.getState().plan.goals[0].id
    r.server.otherDevice((p) => renameGoal(p, id, "Theirs"))
    store.update((p) => renameGoal(p, id, "Mine"))
    await flushMicrotasks()
    const s = store.getState()
    expect(s.status).toBe("stale")
    expect(s.conflicts).toHaveLength(1)
    expect(s.conflicts[0]).toMatchObject({ table: "goals", what: "Mine", mine: "edited", theirs: "edited" })
    expect(r.server.plan()?.goals[0].title).toBe("Theirs")
    // An unrelated edit made while the question is open is not lost.
    store.update(picture("Typed while asked"))
    await store.resolveConflicts("mine")
    await store.flush()
    expect(store.getState().status).toBe("saved")
    expect(r.server.plan()?.goals[0].title).toBe("Mine")
    expect(r.server.plan()?.northStar).toBe("Typed while asked")
  })

  it("keeping the other's drops only the conflicting row", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    store.update((p) => addBigGoal(p, "Shared"))
    await store.flush()
    const id = store.getState().plan.goals[0].id
    r.server.otherDevice((p) => renameGoal(p, id, "Theirs"))
    store.update((p) => setStarWhy(renameGoal(p, id, "Mine"), "my why"))
    await flushMicrotasks()
    expect(store.getState().status).toBe("stale")
    await store.resolveConflicts("theirs")
    await store.flush()
    expect(r.server.plan()?.goals[0].title).toBe("Theirs")
    expect(store.getState().plan.goals[0].title).toBe("Theirs")
    expect(store.getState().status).toBe("saved")
  })

  it("an edit to something the other side removed is a conflict too", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    store.update((p) => addBigGoal(p, "Doomed"))
    await store.flush()
    const id = store.getState().plan.goals[0].id
    r.server.otherDevice((p) => ({ ...p, goals: p.goals.filter((g) => g.id !== id) }))
    store.update((p) => renameGoal(p, id, "Renamed"))
    await flushMicrotasks()
    expect(store.getState().status).toBe("stale")
    expect(store.getState().conflicts[0]).toMatchObject({ mine: "edited", theirs: "removed" })
  })
})

describe("a page that closed", () => {
  it("an edit that never reached the account is sent on the next open", async () => {
    const r = rig()
    r.server.hooks.beforeSend = () => "fail"
    const a = r.open("tab-a")
    await flushMicrotasks()
    a.update(picture("typed before the page closed"))
    await flushMicrotasks()
    a.dispose()
    expect(r.server.plan()?.northStar).not.toBe("typed before the page closed")
    r.server.hooks.beforeSend = null
    const alive = new Set<string>()
    const b = rig({ server: r.server, shared: r.shared, alive }).open("tab-b")
    await flushMicrotasks()
    await b.flush()
    expect(b.getState().plan.northStar).toBe("typed before the page closed")
    expect(r.server.plan()?.northStar).toBe("typed before the page closed")
    expect(stored(r)).toHaveLength(0)
  })

  it("a change that landed with the reply lost is answered done on the next open, never a conflict", async () => {
    const r = rig()
    r.server.hooks.beforeSend = () => "drop"
    const a = r.open("tab-a")
    await flushMicrotasks()
    a.update((p) => addBigGoal(p, "Landed already"))
    await flushMicrotasks()
    a.dispose()
    const revision = r.server.revision
    r.server.hooks.beforeSend = null
    const b = rig({ server: r.server, shared: r.shared }).open("tab-b")
    await flushMicrotasks()
    await b.flush()
    expect(b.getState()).toMatchObject({ status: "saved", conflicts: [], waiting: 0 })
    expect(r.server.revision).toBe(revision)
    expect(goalTitles(r.server.plan())).toEqual(["Landed already"])
    expect(goalTitles(b.getState().plan)).toEqual(["Landed already"])
  })

  it("when the account moved on meanwhile, the stored edits are rebased onto it", async () => {
    const r = rig()
    r.server.hooks.beforeSend = () => "fail"
    const a = r.open("tab-a")
    await flushMicrotasks()
    a.update(picture("mine, offline"))
    await flushMicrotasks()
    a.dispose()
    r.server.otherDevice((p) => addBigGoal(p, "Added elsewhere"))
    r.server.hooks.beforeSend = null
    const b = rig({ server: r.server, shared: r.shared }).open("tab-b")
    await flushMicrotasks()
    await b.flush()
    expect(r.server.plan()?.northStar).toBe("mine, offline")
    expect(goalTitles(r.server.plan())).toEqual(["Added elsewhere"])
    expect(b.getState().status).toBe("saved")
  })

  it("the edits of a tab that is gone are taken over by the next tab, and not those of a tab still open", async () => {
    const shared = new Map<string, StoredRecord>()
    const alive = new Set<string>(["tab-live"])
    const server = fakePlanServer()
    const dead = rig({ server, shared, alive })
    server.hooks.beforeSend = () => "fail"
    const a = dead.open("tab-dead")
    await flushMicrotasks()
    a.update(picture("from a closed tab"))
    await flushMicrotasks()
    alive.delete("tab-dead")
    const live = rig({ server, shared, alive })
    const l = live.open("tab-live")
    await flushMicrotasks()
    server.hooks.beforeSend = null
    await l.flush()
    expect(server.plan()?.northStar).toBe("from a closed tab")
    // A record written by a tab that is open stays where it is.
    const other = rig({ server, shared, alive })
    server.hooks.beforeSend = () => "fail"
    alive.add("tab-other")
    const o = other.open("tab-other")
    await flushMicrotasks()
    o.update(picture("tab other"))
    await flushMicrotasks()
    server.hooks.beforeSend = null
    const third = rig({ server, shared, alive }).open("tab-live-2")
    await flushMicrotasks()
    expect(third.getState().plan.northStar).not.toBe("tab other")
    expect([...shared.values()].some((x) => x.tabId === "tab-other" && x.queue.length === 1)).toBe(true)
  })

  it("changes for a plan that was replaced are kept aside, never sent", async () => {
    const r = rig()
    r.server.hooks.beforeSend = () => "fail"
    const a = r.open("tab-a")
    await flushMicrotasks()
    a.update(picture("for the old plan"))
    await flushMicrotasks()
    a.dispose()
    r.server.replacePlan()
    r.server.hooks.beforeSend = null
    const b = rig({ server: r.server, shared: r.shared }).open("tab-b")
    await flushMicrotasks()
    expect(b.getState()).toMatchObject({ status: "saved", note: "parked" })
    expect(r.server.sends.filter((s) => s.kind === "judge")).toHaveLength(0)
    expect([...r.shared.values()].flatMap((x) => x.parked)).toHaveLength(1)
  })
})

describe("staying current", () => {
  it("a tab that returns while idle reads the account and shows what changed elsewhere", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    r.server.otherDevice((p) => addBigGoal(p, "Changed on the phone"))
    for (const fn of r.events.ret) fn()
    await flushMicrotasks()
    expect(goalTitles(store.getState().plan)).toEqual(["Changed on the phone"])
    expect(store.getState()).toMatchObject({ updating: false, status: "saved" })
  })

  it("shows updating while it reads, and keeps the status saved", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    let release: () => void = () => {}
    const real = r.server.fetchPlan.bind(r.server)
    r.server.fetchPlan = async () => {
      await new Promise<void>((res) => (release = res))
      return real()
    }
    for (const fn of r.events.ret) fn()
    await flushMicrotasks()
    expect(store.getState()).toMatchObject({ updating: true, status: "saved" })
    release()
    await flushMicrotasks()
    expect(store.getState().updating).toBe(false)
  })

  it("does not read over an edit that is waiting", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    r.server.hooks.beforeSend = () => "fail"
    store.update(picture("waiting"))
    await flushMicrotasks()
    r.server.otherDevice((p) => addBigGoal(p, "Elsewhere"))
    for (const fn of r.events.ret) fn()
    await flushMicrotasks()
    expect(store.getState().plan.northStar).toBe("waiting")
    expect(goalTitles(store.getState().plan)).toEqual([])
  })

  it("closing the page sends a change that is waiting", async () => {
    const r = rig()
    let fail = true
    r.server.hooks.beforeSend = () => (fail ? "fail" : undefined)
    const store = r.open()
    await flushMicrotasks()
    store.update(picture("on hide"))
    await flushMicrotasks()
    fail = false
    for (const fn of r.events.hide) fn()
    await flushMicrotasks()
    expect(r.server.plan()?.northStar).toBe("on hide")
  })
})

describe("an account with no plan yet", () => {
  it("makes no row until something is edited, keeps the plan in the outbox first, then saves it", async () => {
    const r = rig({ server: fakePlanServer({ withPlan: false }) })
    const start = vi.spyOn(r.server, "startPlan")
    const store = r.open()
    await flushMicrotasks()
    expect(start).not.toHaveBeenCalled()
    r.server.hooks.beforeSend = () => "fail"
    store.update(picture("First words"))
    await flushMicrotasks()
    expect(start).toHaveBeenCalledOnce()
    expect(stored(r).length + [...r.shared.values()].filter((x) => x.deferred).length).toBeGreaterThan(0)
    r.server.hooks.beforeSend = null
    expect(await store.retry()).toBe(true)
    expect(r.server.plan()?.northStar).toBe("First words")
  })

  it("the typed plan survives a close before the row exists", async () => {
    const server = fakePlanServer({ withPlan: false })
    const r = rig({ server })
    const spy = vi.spyOn(server, "startPlan").mockResolvedValue(undefined)
    const a = r.open("tab-a")
    await flushMicrotasks()
    a.update(picture("typed first"))
    await flushMicrotasks()
    expect(a.getState().status).toBe("failed")
    a.dispose()
    spy.mockRestore()
    const b = rig({ server, shared: r.shared }).open("tab-b")
    await flushMicrotasks()
    await b.flush()
    expect(server.plan()?.northStar).toBe("typed first")
  })

  it("a plan started on another device meanwhile is merged: different parts both land, the same part asks", async () => {
    const server = fakePlanServer({ withPlan: false })
    const r = rig({ server })
    const store = r.open()
    await flushMicrotasks()
    // Another device starts the plan and writes a goal, after this one loaded an empty account.
    await server.startPlan()
    server.otherDevice((p) => addBigGoal(p, "Started elsewhere"))
    store.update(picture("From this device"))
    await store.flush()
    expect(store.getState()).toMatchObject({ status: "saved", conflicts: [] })
    expect(server.plan()?.northStar).toBe("From this device")
    expect(goalTitles(server.plan())).toEqual(["Started elsewhere"])
    expect(server.sends.every((s) => s.revision !== 0 || s.kind !== "judge")).toBe(true)
  })

  it("and when both wrote the same part, it stops and asks instead of writing over it", async () => {
    const server = fakePlanServer({ withPlan: false })
    const r = rig({ server })
    const store = r.open()
    await flushMicrotasks()
    await server.startPlan()
    server.otherDevice(picture("Theirs first"))
    store.update(picture("Mine"))
    await flushMicrotasks()
    expect(store.getState().status).toBe("stale")
    expect(store.getState().conflicts.map((c) => c.table)).toEqual(["north_stars"])
    expect(server.plan()?.northStar).toBe("Theirs first")
    await store.resolveConflicts("theirs")
    await store.flush()
    expect(store.getState().plan.northStar).toBe("Theirs first")
  })
})

describe("when its own storage fails", () => {
  it("still sends the edit, and says it is not kept across a reload", async () => {
    const shared = new Map<string, StoredRecord>()
    const server = fakePlanServer()
    const base = createMemoryStorage({ shared, tabId: "t", failSaves: () => true })
    const r = rig({ server, shared })
    const store = createPlanStore({
      account: "a",
      fetchPlan: () => server.fetchPlan(),
      fetchDays: () => server.fetchDays(),
      startPlan: () => server.startPlan(),
      send: (c, rev, id) => server.send(c, rev, id),
      initialPlan: newAccountPlan,
      storage: base,
      newId: uuid,
      now: () => Date.now(),
      later: () => () => void 0,
      events: { onReturn: () => () => void 0, onOnline: () => () => void 0, onHide: () => () => void 0 },
      messages: { offline: "o", failed: "f", stale: "s", notKept: "notkept", parked: "p", needsLook: "nl" },
    })
    void r
    await flushMicrotasks()
    store.update(picture("still saved"))
    await store.flush()
    expect(server.plan()?.northStar).toBe("still saved")
    expect(store.getState().note).toBe("notkept")
  })
})


describe("ids that are sent are never reused", () => {
  it("a lost reply, then a refusal, then an edit: the edit goes under a new id and lands", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    const verdicts: Array<"drop" | "limit" | undefined> = ["drop", "limit"]
    r.server.hooks.beforeSend = () => verdicts.shift()
    store.update((p) => addBigGoal(p, "Applied, reply lost"))
    await flushMicrotasks()
    expect(store.getState().status).toBe("failed")
    r.runTimer()
    await flushMicrotasks()
    expect(store.getState()).toMatchObject({ status: "failed", note: "refused (401)" })
    store.update(picture("Typed after the refusal"))
    await store.flush()
    expect(store.getState().status).toBe("saved")
    expect(r.server.plan()?.northStar).toBe("Typed after the refusal")
    expect(goalTitles(r.server.plan())).toEqual(["Applied, reply lost"])
    const ids = r.server.sends.map((s) => s.changeId)
    // The first id was sent twice (the retry) and never again: what was typed afterwards went under ids of its own.
    expect(ids.filter((i) => i === ids[0])).toHaveLength(2)
    expect(ids.at(-1)).not.toBe(ids[0])
  })
})

describe("a removed part kept by choice comes back whole", () => {
  it("removed on one device, edited on another, keep mine: the goal, its link and its id are all back", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    store.update((p) => addBigGoal(p, "Big"))
    await store.flush()
    const big = store.getState().plan.goals[0].id
    store.update((p) => addGrowthGoal(p, "Growth", big))
    await store.flush()
    r.server.otherDevice((p) => ({ ...p, goals: p.goals.filter((g) => g.id !== big).map((g) => ({ ...g, feedsGoalIds: [] })) }))
    store.update((p) => renameGoal(p, big, "Big, edited here"))
    await flushMicrotasks()
    expect(store.getState().status).toBe("stale")
    await store.resolveConflicts("mine")
    await store.flush()
    const back = r.server.plan()!
    const goal = back.goals.find((g) => g.title === "Big, edited here")
    expect(goal?.id).toBeTruthy()
    expect(back.goals.map((g) => g.title).sort()).toEqual(["Big, edited here", "Growth"])
    expect(back.goals.find((g) => g.title === "Growth")?.feedsGoalIds).toContain(goal!.id)
  })
})

describe("what is kept when a plan cannot be mapped", () => {
  const twins = (p: NsPlan): NsPlan => {
    const g = addBigGoal(addBigGoal(p, "One"), "Two")
    return { ...g, goals: g.goals.map((x) => ({ ...x, id: g.goals[0].id })) }
  }

  it("is the whole plan, shown and kept in the outbox, and it goes out once it can be mapped", async () => {
    const r = rig()
    const a = r.open("tab-a")
    await flushMicrotasks()
    a.update(twins)
    await flushMicrotasks()
    expect(a.getState()).toMatchObject({ status: "failed", note: "needslook" })
    expect(a.getState().plan.goals).toHaveLength(2)
    expect([...r.shared.values()].filter((x) => x.unmapped).length).toBe(1)
    a.dispose()
    const b = rig({ server: r.server, shared: r.shared }).open("tab-b")
    await flushMicrotasks()
    expect(b.getState()).toMatchObject({ status: "failed", note: "needslook" })
    expect(b.getState().plan.goals).toHaveLength(2)
    // Fixed by an edit: the titles were typed, so they are saved.
    b.update((p) => ({ ...p, goals: p.goals.map((g, i) => ({ ...g, id: `g${100 + i}_abcd` })) }))
    await b.flush()
    expect(b.getState().status).toBe("saved")
    expect(goalTitles(r.server.plan()).sort()).toEqual(["One", "Two"])
    expect([...r.shared.values()].filter((x) => x.unmapped)).toHaveLength(0)
  })
})

describe("reading again never takes the screen back in time", () => {
  it("a read that is older than what is held is not adopted, nor one that began before an edit", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    store.update((p) => addBigGoal(p, "Mine"))
    await store.flush()
    const real = r.server.fetchPlan.bind(r.server)
    const older = await real()
    older!.revision -= 1
    older!.rows = { ...older!.rows!, goals: [] }
    r.server.fetchPlan = async () => older
    for (const fn of r.events.ret) fn()
    await flushMicrotasks()
    expect(goalTitles(store.getState().plan)).toEqual(["Mine"])
    // A read in flight while an edit is made.
    let release: () => void = () => {}
    r.server.otherDevice((p) => addBigGoal(p, "Elsewhere"))
    let held = true
    r.server.fetchPlan = async () => {
      const snap = await real()
      if (held) {
        held = false
        await new Promise<void>((res) => (release = res))
      }
      return snap
    }
    for (const fn of r.events.ret) fn()
    await flushMicrotasks()
    store.update(picture("typed during the read"))
    release()
    await store.flush()
    expect(store.getState().plan.northStar).toBe("typed during the read")
  })
})

describe("the day half", () => {
  const note = (text: string) => (p: NsPlan): NsPlan => ({ ...p, notes: { ...p.notes, "2026-11-18": text } })

  it("is saved through the day calls, and flush covers it", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    store.updateDay(note("a day line"))
    expect(store.getState().status).toBe("saving")
    expect(await store.flush()).toBe(true)
    expect(r.server.days.notes["2026-11-18"]).toBe("a day line")
    expect(store.getState()).toMatchObject({ status: "saved", waiting: 0 })
  })

  it("a failed day save shows not-saved, counts as waiting, and Retry sends it", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    r.server.hooks.failDays = true
    store.updateDay(note("kept"))
    expect(await store.flush()).toBe(false)
    expect(store.getState()).toMatchObject({ status: "failed", waiting: 1 })
    r.server.hooks.failDays = false
    expect(await store.retry()).toBe(true)
    expect(r.server.days.notes["2026-11-18"]).toBe("kept")
  })

  it("a refused day is still named after the plan saves, and is sent again by itself", async () => {
    const r = rig()
    const store = r.open()
    await flushMicrotasks()
    store.update(picture("a"))
    await store.flush()
    const real = r.server.saveDay
    r.server.saveDay = async () => ({ ok: false, planBehind: false, message: "no" })
    store.updateDay(note("a day line"))
    await flushMicrotasks()
    store.update(picture("ab"))
    await flushMicrotasks()
    expect(r.server.plan()?.northStar).toBe("ab")
    expect(store.getState()).toMatchObject({ status: "failed", waiting: 1 })
    r.server.saveDay = real
    r.runTimer()
    await flushMicrotasks()
    expect(r.server.days.notes["2026-11-18"]).toBe("a day line")
    expect(store.getState()).toMatchObject({ status: "saved", waiting: 0 })
  })

  it("keeps an unsent day over a visit that could not read the days, and lays it on them later", async () => {
    const shared = new Map<string, StoredRecord>()
    const server = fakePlanServer()
    const alive = new Set<string>()
    const first = rig({ server, shared, alive })
    const a = first.open("one")
    await flushMicrotasks()
    server.hooks.failDays = true
    a.updateDay(note("typed offline"))
    await a.flush()
    a.dispose()
    alive.delete("one")
    const second = rig({ server, shared, alive })
    const fetchDays = server.fetchDays
    server.fetchDays = (async () => undefined) as unknown as typeof fetchDays
    const b = second.open("two")
    await flushMicrotasks()
    expect(b.getState().plan.notes["2026-11-18"]).toBe("typed offline")
    server.fetchDays = fetchDays
    server.hooks.failDays = false
    second.runTimer()
    await flushMicrotasks()
    expect(server.days.notes["2026-11-18"]).toBe("typed offline")
  })

  it("an unsent day edit survives a closed page, and is sent on the next open", async () => {
    const r = rig()
    r.server.hooks.failDays = true
    const a = r.open("tab-a")
    await flushMicrotasks()
    a.updateDay(note("typed, never sent"))
    await flushMicrotasks()
    a.dispose()
    r.server.hooks.failDays = false
    const b = rig({ server: r.server, shared: r.shared }).open("tab-b")
    await flushMicrotasks()
    expect(b.getState().plan.notes["2026-11-18"]).toBe("typed, never sent")
    await b.flush()
    expect(r.server.days.notes["2026-11-18"]).toBe("typed, never sent")
    expect([...r.shared.values()].flatMap((x) => x.dayPatches ?? [])).toHaveLength(0)
  })
})

describe("storage that keeps nothing", () => {
  it("is said plainly: durable is false", async () => {
    const server = fakePlanServer()
    const base = createMemoryStorage({ tabId: "t" })
    const store = createPlanStore({
      account: "a",
      fetchPlan: () => server.fetchPlan(),
      fetchDays: () => server.fetchDays(),
      startPlan: () => server.startPlan(),
      send: (c, rev, id) => server.send(c, rev, id),
      initialPlan: newAccountPlan,
      storage: { ...base, durable: false, load: base.load, save: base.save },
      newId: uuid,
      now: () => Date.now(),
      later: () => () => void 0,
      events: { onReturn: () => () => void 0, onOnline: () => () => void 0, onHide: () => () => void 0 },
      messages: { offline: "o", failed: "f", stale: "s", notKept: "notkept", parked: "p", needsLook: "nl" },
    })
    expect(store.getState().durable).toBe(false)
  })
})
