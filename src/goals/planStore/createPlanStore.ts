/**
 * THE SAVE ENGINE BEHIND `PlanStore`.
 *
 * Every outside thing it needs (the network, the browser's storage, the clock, the page's events) is
 * handed in, so the tests run it against plain objects.
 *
 * THE RULES
 *   - An edit becomes a change (rows written and removed) the moment it is made, and is kept in the
 *     outbox (`outbox.ts`) BEFORE the first send. It leaves the outbox only when the account confirms
 *     its change id. Nothing typed is dropped by a failure, a reload or a closed page.
 *   - One change goes at a time, in order. A change that was sent once is never edited again (it may
 *     have landed with the reply lost); later edits become the next change. Edits made before a
 *     change's first send fold into it.
 *   - A send the account refuses as stale, or answers "done" (it had already applied that change id),
 *     is followed by a re-read; the pending changes are then rebased onto the fresh rows row by row
 *     (`reconcile.ts`). Only a row changed on both sides stops anything: the person keeps theirs or
 *     the other's.
 *   - On load the account is read, then the outbox replayed: sent as it is, so a change that landed
 *     before the page closed is answered "done" and one that did not is applied.
 *   - When idle, a return to the tab or a return to the network re-reads the account.
 *   - A failed send backs off (1 s, 2 s, ... 30 s) and shows "not saved, retry"; a refused text waits
 *     for an edit.
 */

import type { NsPlan } from "@/src/goals/types"
import type { PlanRows } from "@/src/db/lifePlanTypes"
import type { LoadedPlan, SendResult } from "@/src/goals/lifePlanClient"
import { daysOn, emptyDayRecord, layDayPatches, patchesForPlan, recordAfterPatch, type DayRecord } from "@/src/goals/lifePlanDayService"
import type { DayPatch } from "@/src/db/lifePlanDayTypes"
import type { DaySaveOutcome } from "@/src/goals/lifePlanDayClient"
import type { PlanChanges } from "@/src/db/lifePlanTypes"
import { planToRows, rowsToPlan } from "@/src/goals/lifePlanMapper"
import type { PlanStore, PlanStoreState, SaveStatus } from "./types"
import { applyChanges, composePending, emptyRows, isEmptyPending, pendingFromDiff, prunePending, type Pending } from "./pending"
import { chooseMine, rebase, type PlanConflict } from "./reconcile"
import { emptyRecord, type OutboxEntry, type OutboxRecord, type OutboxStorage } from "./outbox"

export interface PlanStoreDeps {
  account: string
  fetchPlan(): Promise<LoadedPlan | undefined>
  fetchDays(): Promise<DayRecord | undefined>
  startPlan(): Promise<{ id: string; revision: number } | undefined>
  send(changes: PlanChanges, revision: number, changeId: string): Promise<SendResult>
  /** Send one day's patch; `savePlanFirst` is the store's own plan save, awaited once if the account has not caught up. Absent: days are not saved. */
  saveDay?(patch: DayPatch, savePlanFirst: () => Promise<boolean>): Promise<DaySaveOutcome>
  /** The plan an account with nothing in it starts from. */
  initialPlan(): NsPlan
  storage: OutboxStorage
  /** A fresh unique id: a change's, and a new part's. */
  newId(): string
  now(): number
  /** Run `fn` after `ms`; returns the cancel. */
  later(fn: () => void, ms: number): () => void
  /** Page events. Each returns its undo. */
  events: {
    /** The tab became visible or focused. */
    onReturn(fn: () => void): () => void
    /** The network came back. */
    onOnline(fn: () => void): () => void
    /** The page is being hidden or closed. */
    onHide(fn: () => void): () => void
  }
  messages: {
    offline: string
    failed: string
    stale: string
    notKept: string
    parked: string
    /** A change the plan cannot hold as it stands (a repeated name, a shape the account refuses). */
    needsLook: string
  }
}

/** Seconds between tries after a failed send, doubling to the last. */
export const BACKOFF_MS = [1000, 2000, 4000, 8000, 15000, 30000]

export function createPlanStore(deps: PlanStoreDeps): PlanStore {
  let state: PlanStoreState = {
    plan: deps.initialPlan(),
    loaded: false,
    status: "loading",
    waiting: 0,
    note: "",
    updating: false,
    conflicts: [],
    durable: deps.storage.durable,
  }
  const listeners = new Set<() => void>()
  const set = (patch: Partial<PlanStoreState>) => {
    state = { ...state, ...patch }
    for (const l of listeners) l()
  }

  // The revision to quote, and the account's rows with every pending change on top.
  let planId: string | null = null
  let local: PlanRows | null = null
  let revision = 0
  let ids = new Map<string, string>()
  let queue: OutboxEntry[] = []
  let deferred: NsPlan | null = null
  let parked: OutboxEntry[] = []

  let loaded = false
  let disposed = false
  let loading: Promise<void> | null = null
  let pump: Promise<void> | null = null
  let inflight: OutboxEntry | null = null
  let failures = 0
  let cancelRetry: (() => void) | null = null
  let resolution: { fresh: { rows: PlanRows; revision: number } } | null = null
  let held: Array<(p: NsPlan) => NsPlan> = []
  let refreshing = false
  /** Counts every edit, so a read that began before one is never adopted over it. */
  let edits = 0
  /** A plan the account could not take (the mapper refused it): kept whole, shown, and tried again with the next edit. */
  let unmapped: NsPlan | null = null
  // The day half: what the account holds (null until read), the patches not yet confirmed (kept in the outbox), and the one chain that sends them.
  let accountDays: DayRecord | null = null
  let dayPatches: DayPatch[] = []
  /** While the account's days could not be read: what the days on screen are measured from. */
  let unreadBase: DayRecord = emptyDayRecord()
  let dayChain: Promise<boolean> = Promise.resolve(true)
  let dayBusy = false
  const blockedDays = new Set<string>()
  let durableWarned = false
  /** A note that stays while everything else is fine: edits set aside, or storage that cannot keep them. */
  let sticky = ""
  /** Changes sent at least once: never edited again, because the first send may have landed. */
  const sentOnce = new Set<string>()

  // -------------------------------------------------------------------------- the outbox on disk
  let writing: Promise<void> = Promise.resolve()
  const persist = (): Promise<void> => {
    const record: OutboxRecord = { v: 1, queue: queue.map((e) => ({ ...e })), deferred, parked, dayPatches, unmapped }
    if (dayPatches.length > 0) record.dayBase = daysOn(accountDays ?? unreadBase, dayPatches.map((p) => p.date))
    writing = writing.then(
      // A store that has been closed never writes again: the one that replaced it owns the record now.
      () => (disposed ? undefined : deps.storage.save(deps.account, record)),
    ).catch(() => {
      // The edit is still in memory and will be sent; only a reload before then would lose it, and the person is told.
      if (!durableWarned) {
        durableWarned = true
        sticky = sticky || deps.messages.notKept
        set({ note: state.note || sticky, durable: false })
      }
    })
    return writing
  }

  /** The status as it is now: reads `state` afresh, so a check after an `await` is not narrowed by one before it. */
  const isStatus = (s: SaveStatus) => state.status === s
  const waitingCount = () => queue.reduce((n, e) => n + e.edits, 0) + (deferred ? 1 : 0) + (unmapped ? 1 : 0) + dayPatches.length
  const idle = () => loaded && !pump && !inflight && !dayBusy && queue.length === 0 && deferred === null && unmapped === null && dayPatches.length === 0 && !resolution

  // -------------------------------------------------------------------------- from rows to the screen
  const daysOf = (days: DayRecord | undefined, plan: NsPlan): Partial<NsPlan> => {
    if (!days) return { daily: plan.daily, logged: plan.logged, notes: plan.notes, journal: plan.journal, numbers: plan.numbers }
    // What the account holds, with the day edits it has not confirmed laid back over it.
    accountDays = days
    const r = dayPatches.reduce((rec, patch) => recordAfterPatch(rec, patch), days)
    return { daily: r.daily, logged: r.logged, notes: r.notes, journal: r.journal, numbers: r.numbers ?? {} }
  }

  const planFromRows = (rows: PlanRows | null, days: DayRecord | undefined, current: NsPlan): NsPlan => {
    const base = (rows ? rowsToPlan(rows) : null) ?? deps.initialPlan()
    return { ...base, ...daysOf(days, current) } as NsPlan
  }

  const idsFrom = (rows: PlanRows | null) => new Map((rows?.nodes ?? []).map((n) => [n.local_id, n.id]))

  const adopt = (fresh: { rows: PlanRows | null; revision: number; planId: string | null }, days: DayRecord | undefined) => {
    planId = fresh.planId
    local = fresh.rows
    revision = fresh.revision
    ids = idsFrom(fresh.rows)
    set({ plan: planFromRows(fresh.rows, days, state.plan) })
  }

  // -------------------------------------------------------------------------- load and replay
  const load = (): Promise<void> => {
    if (loaded) return Promise.resolve()
    if (loading) return loading
    loading = (async () => {
      const [fetched, days, stored] = await Promise.all([
        deps.fetchPlan(),
        deps.fetchDays(),
        deps.storage.load(deps.account).catch(() => emptyRecord()),
      ])
      loading = null
      // A read that failed is "nobody knows", never "empty": nothing may be saved over it.
      if (fetched === undefined) {
        set({ loaded: true, status: "offline", note: deps.messages.offline })
        return
      }
      loaded = true
      failures = 0
      adopt({ rows: fetched.rows, revision: fetched.revision, planId: fetched.planId }, days)
      accountDays = days ?? null
      parked = stored.parked
      queue = []
      deferred = null

      // Changes built for a plan that is not this one (the copy space was reset): kept aside, never sent.
      const mine = stored.queue.filter((e) => e.planId === planId)
      const stray = stored.queue.filter((e) => e.planId !== planId)
      if (stray.length > 0) {
        parked = [...parked, ...stray]
        sticky = deps.messages.parked
      }
      if (mine.length > 0) {
        queue = mine
        for (const e of mine) sentOnce.add(e.changeId)
        // Quoted as built: a change that landed last time is answered "done"; one that did not, applied;
        // a plan that moved on is refused and rebased.
        revision = mine[0].baseRevision
        local = mine.reduce<PlanRows | null>((rows, e) => applyChanges(rows, e.pending.changes), fetched.rows)
        ids = idsFrom(local)
        set({ plan: planFromRows(local, days, state.plan) })
      }
      if (stored.deferred) {
        // A plan typed before the account had a row. If a row has appeared since, it is rebased like any other change.
        deferred = stored.deferred
        set({ plan: { ...stored.deferred, ...daysOf(days, stored.deferred) } as NsPlan })
      }
      // Day edits not yet confirmed: laid over what the account holds, and sent again.
      if (days && stored.dayPatches.length > 0) {
        const laid = stored.dayBase ? layDayPatches(stored.dayPatches, stored.dayBase, days) : { record: days, clashes: stored.dayPatches }
        const record = laid.clashes.reduce((r, patch) => recordAfterPatch(r, patch), laid.record)
        dayPatches = patchesForPlan(days, { ...state.plan, daily: record.daily, logged: record.logged, notes: record.notes, journal: record.journal, numbers: record.numbers ?? {} } as NsPlan)
        set({ plan: { ...state.plan, daily: record.daily, logged: record.logged, notes: record.notes, journal: record.journal, numbers: record.numbers ?? {} } as NsPlan })
      }
      if (!days && stored.dayPatches.length > 0) {
        // The days could not be read: the edits stay in the outbox and on screen, and are laid on the account's once it answers.
        unreadBase = stored.dayBase ?? emptyDayRecord()
        dayPatches = stored.dayPatches
        const record = dayPatches.reduce((r, patch) => recordAfterPatch(r, patch), unreadBase)
        set({ plan: { ...state.plan, ...record, numbers: record.numbers ?? {} } as NsPlan })
      }
      // A plan the mapper refused last time: shown again, and tried again with the next edit or Retry.
      if (stored.unmapped) {
        unmapped = stored.unmapped
        set({ plan: { ...stored.unmapped, ...daysOf(undefined, state.plan) } as NsPlan })
      }
      if (stray.length > 0 || stored.queue.length > 0 || stored.deferred || stored.dayPatches.length > 0 || stored.unmapped) await persist()

      const looking = unmapped !== null
      set({
        loaded: true,
        status: looking ? "failed" : queue.length > 0 || deferred || dayPatches.length > 0 ? "saving" : "saved",
        waiting: waitingCount(),
        note: looking ? deps.messages.needsLook : sticky,
      })
      const queuedEdits = held
      held = []
      for (const change of queuedEdits) update(change)
      void start()
      void startDays()
    })()
    return loading
  }

  // -------------------------------------------------------------------------- making a change
  const mintIds = () => ({
    planId: planId!,
    userId: "",
    idFor: (localId: string) => {
      const had = ids.get(localId)
      if (had) return had
      const made = deps.newId()
      ids.set(localId, made)
      return made
    },
  })

  function update(change: (plan: NsPlan) => NsPlan): void {
    if (!loaded) {
      // Before the first read answers: remembered, and applied to what it finds.
      held.push(change)
      return
    }
    if (state.status === "offline") return
    const next = change(state.plan)
    if (next === state.plan) return
    edits += 1
    commit(next)
  }

  /** Turn the plan as it now stands into a change in the outbox. */
  function commit(next: NsPlan): void {
    if (planId === null) {
      // The account has no plan row yet. The whole plan is kept until the row exists.
      deferred = next
      set({ plan: next, waiting: waitingCount(), status: "saving" })
      void persist()
      void start()
      return
    }

    let after: PlanRows
    try {
      after = planToRows(next, mintIds())
    } catch {
      // The mapper refuses a plan whose parts share an id. The screen keeps it, and so does the outbox: the whole plan is
      // held, and goes out as soon as it can be mapped (the next edit, or Retry). Nothing typed is dropped.
      unmapped = next
      set({ plan: next, status: "failed", note: deps.messages.needsLook, waiting: waitingCount() })
      void persist()
      return
    }
    if (unmapped) {
      unmapped = null
      if (state.status === "failed" && state.note === deps.messages.needsLook) set({ note: "" })
    }
    const part = pendingFromDiff(local, after)
    if (isEmptyPending(prunePending(part))) {
      set({ plan: next })
      void persist()
      return
    }
    local = applyChanges(local, part.changes)
    const tail = queue[queue.length - 1]
    if (queue[0]?.blocked && queue[0] !== inflight) {
      // A refused change cannot go until it is fixed, and the fix may be in a later one: they become one. It was sent
      // before, so it goes under a NEW id: an id that has been sent is never reused (the account would answer "done" to it).
      let all = queue[0].pending
      for (const e of queue.slice(1)) all = composePending(all, e.pending)
      const merged = composePending(all, part)
      const count = queue.reduce((n, e) => n + e.edits, 0) + 1
      queue = isEmptyPending(merged) ? [] : [{ ...queue[0], changeId: deps.newId(), pending: merged, edits: count, blocked: undefined }]
    } else if (tail && tail !== inflight && !sentOnce.has(tail.changeId)) {
      // Not sent yet: this edit is part of it.
      const merged = composePending(tail.pending, part)
      queue[queue.length - 1] = { ...tail, pending: merged, edits: tail.edits + 1, blocked: undefined }
      if (isEmptyPending(merged)) queue.pop()
    } else {
      queue.push({ changeId: deps.newId(), baseRevision: revision, planId: planId!, pending: part, edits: 1, createdAt: deps.now() })
    }
    if (state.status !== "stale") set({ plan: next, status: "saving", waiting: waitingCount(), note: "" })
    else set({ plan: next, waiting: waitingCount() })
    void persist()
    void start()
  }

  // -------------------------------------------------------------------------- the day half
  /** Day patches the account does not hold yet. Recomputed from the plan, and kept in the outbox. */
  const syncDayPatches = () => {
    const next = patchesForPlan(accountDays ?? unreadBase, state.plan).filter((p) => !blockedDays.has(JSON.stringify(p)))
    if (JSON.stringify(next) === JSON.stringify(dayPatches)) return
    dayPatches = next
    void persist()
  }

  /** Everything the plan holds for days that the account does not yet, one day at a time. */
  const runDays = async (): Promise<boolean> => {
    await load()
    if (!deps.saveDay) return true
    if (state.status === "offline" || state.status === "stale") return false
    if (accountDays === null) {
      const days = await deps.fetchDays()
      if (disposed) return false
      if (days === undefined) {
        failed(deps.messages.failed)
        return false
      }
      const laid = layDayPatches(patchesForPlan(unreadBase, state.plan), unreadBase, days)
      const record = laid.clashes.reduce((r, patch) => recordAfterPatch(r, patch), laid.record)
      accountDays = days
      set({ plan: { ...state.plan, ...record, numbers: record.numbers ?? {} } as NsPlan })
    }
    dayBusy = true
    try {
      for (;;) {
        syncDayPatches()
        const patches = dayPatches
        if (patches.length === 0) break
        set({ status: "saving", waiting: waitingCount() })
        for (const patch of patches) {
          const out = await deps.saveDay(patch, flushPlan)
          if (disposed) return false
          if (out.ok) {
            accountDays = recordAfterPatch(accountDays, patch)
            failures = 0
            continue
          }
          if (!out.planBehind && out.limit) {
            blockedDays.add(JSON.stringify(patch))
            set({ note: out.message })
            continue
          }
          failed(out.planBehind ? deps.messages.failed : out.message || deps.messages.failed)
          return false
        }
      }
    } finally {
      dayBusy = false
    }
    syncDayPatches()
    if (!pump && queue.length === 0 && deferred === null && unmapped === null && blockedDays.size === 0 && !isStatus("stale")) {
      set({ status: "saved", waiting: 0, note: sticky })
    }
    return true
  }

  const startDays = (): Promise<boolean> => {
    dayChain = dayChain.then(runDays, runDays)
    return dayChain
  }

  /** The plan's own save, for a day that names parts the account has not got yet. */
  async function flushPlan(): Promise<boolean> {
    for (;;) {
      if (disposed) return false
      await start()
      if (queue.length === 0 && deferred === null && !resolution) return state.status !== "offline" && state.status !== "stale"
      if (state.status === "failed" || state.status === "stale" || state.status === "offline") return false
    }
  }

  function updateDay(change: (plan: NsPlan) => NsPlan): void {
    if (!loaded) {
      held.push(change)
      return
    }
    if (state.status === "offline") return
    const next = change(state.plan)
    if (next === state.plan) return
    edits += 1
    set({ plan: next, status: state.status === "stale" || state.status === "failed" ? state.status : "saving" })
    syncDayPatches()
    set({ waiting: waitingCount() })
    // An account with no plan row yet cannot take a day: the plan is saved first (its ids are what the day names).
    if (planId === null && deferred === null) {
      deferred = next
      void persist()
      void start()
    }
    void startDays()
  }

  // -------------------------------------------------------------------------- sending
  const stop = () => {
    cancelRetry?.()
    cancelRetry = null
  }

  const failed = (note: string) => {
    failures += 1
    set({ status: "failed", note, waiting: waitingCount() })
    stop()
    cancelRetry = deps.later(() => {
      cancelRetry = null
      void start()
    }, BACKOFF_MS[Math.min(failures - 1, BACKOFF_MS.length - 1)])
  }

  /** Read the account again and rebase what is pending onto it. Returns false when the read failed. */
  async function reconcile(): Promise<boolean> {
    const [fresh, days] = await Promise.all([deps.fetchPlan(), deps.fetchDays()])
    if (fresh === undefined) return false
    if (fresh.planId !== planId || fresh.rows === null) {
      // The plan this device was saving to is gone. What is pending is kept aside, and the screen follows the account.
      parked = [...parked, ...queue]
      queue = []
      deferred = null
      adopt({ rows: fresh.rows, revision: fresh.revision, planId: fresh.planId }, days)
      sticky = deps.messages.parked
      set({ status: "saved", waiting: 0, note: sticky })
      await persist()
      return true
    }
    // Everything pending, as one change. No await from here to the end of the swap.
    let all: Pending | null = null
    for (const e of queue) all = all ? composePending(all, e.pending) : e.pending
    const rows = fresh.rows
    const result = all ? rebase(all, rows) : null
    if (result && result.conflicts.length > 0) {
      resolution = { fresh: { rows, revision: fresh.revision } }
      const conflicts: PlanConflict[] = result.conflicts
      revision = fresh.revision
      set({ status: "stale", note: deps.messages.stale, conflicts, waiting: waitingCount() })
      return true
    }
    settle(result?.keep ?? null, rows, fresh.revision, fresh.planId!, days)
    return true
  }

  /** Make `pending` (rebased on `rows`) the whole queue, and show the account's plan with it on top. */
  function settle(pending: Pending | null, rows: PlanRows, rev: number, id: string, days: DayRecord | undefined) {
    planId = id
    revision = rev
    const kept = pending && !isEmptyPending(prunePending(pending)) ? prunePending(pending) : null
    local = kept ? applyChanges(rows, kept.changes) : rows
    ids = idsFrom(local)
    queue = kept
      ? [{ changeId: deps.newId(), baseRevision: rev, planId: id, pending: kept, edits: Math.max(1, queue.reduce((n, e) => n + e.edits, 0)), createdAt: deps.now() }]
      : []
    resolution = null
    set({
      plan: planFromRows(local, days, state.plan),
      conflicts: [],
      waiting: waitingCount(),
      status: queue.length > 0 ? "saving" : "saved",
      note: sticky,
    })
    void persist()
  }

  async function run(): Promise<void> {
    await load()
    stop()
    while (!disposed) {
      if (!loaded || state.status === "offline") return
      if (resolution) return

      if (deferred) {
        const started = await deps.startPlan()
        if (!started) return failed(deps.messages.failed)
        planId = started.id
        revision = started.revision
        const plan = deferred
        let part: Pending
        if (started.revision === 0) {
          // The row is new and empty: every row of the plan is written, nothing is removed.
          local = emptyRows(started.id, "")
          part = pendingFromDiff(null, planToRows(plan, mintIds()))
        } else {
          // The row already holds a plan: another device started it while this one looked at an empty account.
          // What this device did is measured against that empty account, and rebased onto what is there.
          const fresh = await deps.fetchPlan()
          if (!fresh || fresh.rows === null || fresh.planId !== started.id) return failed(deps.messages.failed)
          ids = idsFrom(fresh.rows)
          local = fresh.rows
          revision = fresh.revision
          part = pendingFromDiff(planToRows(deps.initialPlan(), mintIds()), planToRows(plan, mintIds()))
        }
        deferred = null
        queue = [{ changeId: deps.newId(), baseRevision: revision, planId: started.id, pending: part, edits: 1, createdAt: deps.now() }, ...queue]
        if (started.revision === 0) local = applyChanges(local, part.changes)
        await persist()
        if (started.revision !== 0) {
          if (!(await reconcile())) return failed(deps.messages.failed)
          continue
        }
      }

      const head = queue[0]
      if (!head) {
        // A day that was refused is tried again after the plan, by the timer and by the next edit alike. (While a day is
        // being sent, this run is the plan save it asked for.)
        if (dayPatches.length > 0 || accountDays === null) {
          if (!dayBusy && deps.saveDay) void startDays()
          return
        }
        failures = 0
        if (!dayBusy && dayPatches.length === 0 && unmapped === null && state.status !== "stale") set({ status: "saved", waiting: 0, note: sticky })
        return
      }
      if (head.blocked) return set({ status: "failed", note: head.blocked })

      await writing
      // An edit made while the outbox was written is folded into this change, under the same id. Sending the older copy
      // would leave the newer one to be answered "done" without it, so the change is taken again as it now stands.
      if (queue[0] !== head) continue
      sentOnce.add(head.changeId)
      inflight = head
      const quoted = revision
      const res = await deps.send(head.pending.changes, quoted, head.changeId)
      inflight = null
      if (disposed) return

      if (res.kind === "ok") {
        failures = 0
        queue = queue.filter((e) => e !== head)
        if (res.revision === quoted + 1) {
          // Applied just now, on top of exactly what was quoted: nothing else moved.
          revision = res.revision
          sentOnce.delete(head.changeId)
          await persist()
          set({ waiting: waitingCount() })
          continue
        }
        // Answered "done" for a change that landed earlier: the plan has moved by at least that, so the rest is rebased.
        await persist()
        if (!(await reconcile())) return failed(deps.messages.failed)
        continue
      }
      if (res.kind === "stale") {
        if (!(await reconcile())) return failed(deps.messages.failed)
        continue
      }
      if (res.kind === "limit") {
        // Refused, and it will be refused again: it waits for an edit. Its id stays used: an edit folded into it goes under a new one.
        head.blocked = res.message
        await persist()
        set({ status: "failed", note: res.message, waiting: waitingCount() })
        return
      }
      return failed(res.message || deps.messages.failed)
    }
  }

  function start(): Promise<void> {
    if (!pump) {
      pump = run().finally(() => {
        pump = null
      })
    }
    return pump
  }

  // -------------------------------------------------------------------------- reading again when idle
  async function refresh(): Promise<void> {
    if (!idle() || refreshing || state.status !== "saved") return
    refreshing = true
    const stamp = edits
    set({ updating: true })
    try {
      const [fresh, days] = await Promise.all([deps.fetchPlan(), deps.fetchDays()])
      // Anything typed since the read began is the engine's to rebase on the next send; the read is dropped. So is a read
      // that is not newer than what is held: a slow answer from before another save must not take the screen back in time.
      if (!fresh || !idle() || edits !== stamp) return
      if (fresh.planId !== planId || fresh.revision > revision) {
        adopt({ rows: fresh.rows, revision: fresh.revision, planId: fresh.planId }, days)
      } else if (fresh.revision === revision && days && JSON.stringify(days) !== JSON.stringify(accountDays)) {
        set({ plan: { ...state.plan, ...daysOf(days, state.plan) } as NsPlan })
      }
    } finally {
      refreshing = false
      if (!disposed) set({ updating: false })
    }
  }

  const offs = [
    deps.events.onReturn(() => void refresh()),
    deps.events.onOnline(() => {
      if (state.status === "offline") void api.retry()
      else if (state.status === "failed") void api.retry()
      else void refresh()
    }),
    deps.events.onHide(() => {
      // A change that is waiting goes now; keepalive lets it outlive the page.
      if ((queue.length > 0 || dayPatches.length > 0) && !pump) void start()
    }),
  ]
  void load()

  async function flush(): Promise<boolean> {
    await load()
    for (;;) {
      if (disposed) return false
      await start()
      if (queue.length === 0 && deferred === null && !resolution) break
      if (state.status === "failed" || state.status === "stale" || state.status === "offline") return false
    }
    if (state.status === "offline" || unmapped) return false
    return startDays()
  }

  const api: PlanStore = {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    update,
    updateDay,
    flush,
    async retry() {
      if (state.status === "offline") {
        set({ status: "loading", note: "" })
        loaded = false
        await load()
        return state.status !== "offline"
      }
      stop()
      for (const e of queue) e.blocked = undefined
      blockedDays.clear()
      failures = 0
      if (unmapped) commit(state.plan)
      if (state.status === "failed") set({ status: "saving", note: "" })
      if (resolution) {
        // Still waiting for a choice: a retry reads the account again.
        resolution = null
        if (!(await reconcile())) return false
        return state.status !== "stale"
      }
      return flush()
    },
    async reload() {
      await flush()
      if (queue.length > 0 || deferred || resolution || unmapped || dayPatches.length > 0) return
      set({ status: "loading" })
      loaded = false
      await load()
    },
    async resolveConflicts(keep) {
      if (!resolution) return
      const { fresh } = resolution
      const days = await deps.fetchDays()
      // Edits made while the question was open are part of the pending changes too.
      let all: Pending | null = null
      for (const e of queue) all = all ? composePending(all, e.pending) : e.pending
      const rebased = all ? rebase(all, fresh.rows) : null
      const pending = !rebased ? null : keep === "mine" ? chooseMine(rebased, local, fresh.rows) : rebased.keep
      settle(pending, fresh.rows, fresh.revision, planId!, days)
      await start()
    },
    dispose() {
      disposed = true
      stop()
      for (const off of offs) off()
    },
  }
  return api
}

export type { PlanConflict }
