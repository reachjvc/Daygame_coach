/**
 * THE OUTBOX: CHANGES THE ACCOUNT HAS NOT CONFIRMED YET, KEPT ON THIS DEVICE.
 *
 * One record per account and per open tab (the copy space's hidden account is just another account).
 * A tab only ever writes its own record, so two tabs of one account never overwrite each other's
 * queue. When a tab opens it also adopts the records of tabs that are gone (their edits would
 * otherwise wait for nobody), and sends them as its own: a change id the account already applied is
 * answered "done", so adopting something twice is harmless.
 *
 * The browser's store sits behind `OutboxStorage` so the engine's tests run against a plain object;
 * IndexedDB is the real one. If IndexedDB cannot be opened, `createBrowserStorage` falls back to
 * memory and the engine says its edits are not kept across a reload.
 */

import type { NsPlan } from "@/src/goals/types"
import type { Pending } from "./pending"
import type { DayPatch } from "@/src/db/lifePlanDayTypes"
import type { DayRecord } from "@/src/goals/lifePlanDayService"

export interface OutboxEntry {
  /** Sent with the save; the account answers "done" for one it already applied. */
  changeId: string
  /** The plan's revision the change was built on. */
  baseRevision: number
  planId: string
  pending: Pending
  /** How many edits are folded into this change (the "N waiting" count). */
  edits: number
  createdAt: number
  /** Why the account refused it for good (a text over its cap); it waits for an edit. */
  blocked?: string
}

export interface OutboxRecord {
  v: 1
  queue: OutboxEntry[]
  /** The whole plan, for an account that has no plan row yet. It is turned into a change once the row exists. */
  deferred: NsPlan | null
  /** Changes built for a plan that no longer exists (the copy space was reset). Kept, never sent. */
  parked: OutboxEntry[]
  /** Day edits (ticks, ratings, notes, numbers) the account has not confirmed, cell by cell. */
  dayPatches: DayPatch[]
  /** The account's days those edits were made on, for telling on a later load whether another device wrote there too. */
  dayBase?: DayRecord
  /** A plan the mapper refused (parts sharing an id): kept whole until it can be mapped. */
  unmapped: NsPlan | null
}

export const emptyRecord = (): OutboxRecord => ({ v: 1, queue: [], deferred: null, parked: [], dayPatches: [], unmapped: null })
export const isRecordEmpty = (r: OutboxRecord) =>
  r.queue.length === 0 && r.deferred === null && r.parked.length === 0 && (r.dayPatches?.length ?? 0) === 0 && !r.unmapped

export interface OutboxStorage {
  /** This tab's record plus those adopted from tabs that are gone. */
  load(account: string): Promise<OutboxRecord>
  /** Replace this tab's record. Throws when it could not be kept. */
  save(account: string, record: OutboxRecord): Promise<void>
  /** False when records do not survive the page (no IndexedDB). */
  readonly durable: boolean
}

/** Several records as one: queues in time order, the first deferred plan, all parked. */
export function mergeRecords(records: OutboxRecord[]): OutboxRecord {
  const out = emptyRecord()
  for (const r of records) {
    out.queue.push(...r.queue)
    out.parked.push(...r.parked)
    out.dayPatches.push(...(r.dayPatches ?? []))
    out.dayBase ??= r.dayBase
    out.deferred ??= r.deferred
    out.unmapped ??= r.unmapped ?? null
  }
  out.queue.sort((a, b) => a.createdAt - b.createdAt)
  return out
}

/** A record of one tab, as the stores hold it. */
export interface StoredRecord extends OutboxRecord {
  key: string
  account: string
  tabId: string
  updatedAt: number
}

/** Which of `others` this tab takes over: those whose tab is no longer alive. */
export async function pickOrphans(others: StoredRecord[], isAlive: (tabId: string, updatedAt: number) => Promise<boolean>): Promise<StoredRecord[]> {
  const out: StoredRecord[] = []
  for (const r of others) if (!(await isAlive(r.tabId, r.updatedAt))) out.push(r)
  return out
}

/** An in-memory storage: tests, and the fallback when IndexedDB is not there. `shared` lets two of them act as two tabs. */
export function createMemoryStorage(opts: { shared?: Map<string, StoredRecord>; tabId?: string; alive?: Set<string>; failSaves?: () => boolean } = {}): OutboxStorage & { tabId: string } {
  const shared = opts.shared ?? new Map<string, StoredRecord>()
  const tabId = opts.tabId ?? "tab"
  const alive = opts.alive ?? new Set<string>()
  alive.add(tabId)
  const key = (account: string, tab: string) => `${account}|${tab}`
  return {
    tabId,
    durable: true,
    async load(account) {
      const mine = shared.get(key(account, tabId))
      const others = [...shared.values()].filter((r) => r.account === account && r.tabId !== tabId)
      const orphans = await pickOrphans(others, async (t) => alive.has(t))
      const merged = mergeRecords([...(mine ? [mine] : []), ...orphans])
      for (const o of orphans) shared.delete(o.key)
      if (orphans.length > 0 || mine) shared.set(key(account, tabId), { ...merged, key: key(account, tabId), account, tabId, updatedAt: Date.now() })
      return merged
    },
    async save(account, record) {
      if (opts.failSaves?.()) throw new Error("storage refused")
      if (isRecordEmpty(record)) shared.delete(key(account, tabId))
      else shared.set(key(account, tabId), { ...record, key: key(account, tabId), account, tabId, updatedAt: Date.now() })
    },
  }
}

// ---------------------------------------------------------------------------------------------
// IndexedDB
// ---------------------------------------------------------------------------------------------

const DB_NAME = "dg-plan-outbox"
const STORE = "records"
const LOCK_PREFIX = "dg-plan-outbox:"
/** Without the Web Locks API there is no way to tell a closed tab; a record untouched this long is taken as closed. */
const STALE_MS = 10 * 60_000

/**
 * How many changes each record holds, beside it in `localStorage`: Log Out has to know at once, without opening
 * the store, whether signing out would drop anything (`src/goals/planFlush.ts`).
 */
export const OUTBOX_COUNT_PREFIX = "plan-outbox:"
export const waitingIn = (r: OutboxRecord) =>
  r.queue.reduce((n, e) => n + e.edits, 0) + r.dayPatches.length + (r.deferred ? 1 : 0) + (r.unmapped ? 1 : 0)
function noteCount(key: string, count: number): void {
  try {
    if (count > 0) window.localStorage.setItem(OUTBOX_COUNT_PREFIX + key, String(count))
    else window.localStorage.removeItem(OUTBOX_COUNT_PREFIX + key)
  } catch {
    /* Storage refused: Log Out then does not know of them. */
  }
}

/** Everything the outbox holds in this browser goes, at a sign-out the person chose. */
export async function forgetOutbox(): Promise<void> {
  if (typeof indexedDB === "undefined") return
  try {
    const d = await openDb()
    const tx = d.transaction(STORE, "readwrite")
    tx.objectStore(STORE).clear()
    await done(tx)
    d.close()
  } catch {
    /* A store that cannot be opened holds nothing anybody can read here. */
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "key" }).createIndex("account", "account")
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error("IndexedDB could not be opened"))
    req.onblocked = () => reject(new Error("IndexedDB is blocked"))
  })
}

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write failed"))
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB write aborted"))
  })
const asPromise = <T,>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

/** The tab holds a lock named after itself for as long as it lives; another tab finds it free only when this one is gone. */
function holdTabLock(tabId: string): void {
  try {
    void navigator.locks?.request(LOCK_PREFIX + tabId, () => new Promise<void>(() => {}))
  } catch {
    /* no Web Locks */
  }
}

async function tabIsAlive(tabId: string, updatedAt: number): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    try {
      const free = await navigator.locks.request(LOCK_PREFIX + tabId, { ifAvailable: true }, async (lock) => lock !== null)
      return !free
    } catch {
      /* fall through to the age rule */
    }
  }
  return Date.now() - updatedAt < STALE_MS
}

export function createIndexedDbStorage(tabId: string): OutboxStorage {
  let dbp: Promise<IDBDatabase> | null = null
  const db = () => (dbp ??= openDb())
  holdTabLock(tabId)
  const key = (account: string, tab: string) => `${account}|${tab}`
  return {
    durable: true,
    async load(account) {
      const d = await db()
      const all = await asPromise<StoredRecord[]>(d.transaction(STORE).objectStore(STORE).index("account").getAll(account))
      const mine = all.find((r) => r.tabId === tabId)
      const orphans = await pickOrphans(all.filter((r) => r.tabId !== tabId), tabIsAlive)
      const merged = mergeRecords([...(mine ? [mine] : []), ...orphans])
      if (orphans.length > 0) {
        // Taken over in one transaction: the orphans' records go as this tab's record is written.
        const tx = d.transaction(STORE, "readwrite")
        const store = tx.objectStore(STORE)
        for (const o of orphans) store.delete(o.key)
        store.put({ ...merged, key: key(account, tabId), account, tabId, updatedAt: Date.now() })
        await done(tx)
        for (const o of orphans) noteCount(o.key, 0)
        noteCount(key(account, tabId), waitingIn(merged))
      }
      return merged
    },
    async save(account, record) {
      const d = await db()
      const tx = d.transaction(STORE, "readwrite")
      if (isRecordEmpty(record)) tx.objectStore(STORE).delete(key(account, tabId))
      else tx.objectStore(STORE).put({ ...record, key: key(account, tabId), account, tabId, updatedAt: Date.now() })
      await done(tx)
      noteCount(key(account, tabId), waitingIn(record))
    },
  }
}

/** IndexedDB when the browser has it, else memory (and `durable` says so). */
let pageStorage: OutboxStorage | null = null
export function createBrowserStorage(): OutboxStorage {
  // One per page: the tab's id and its lock last as long as the page, however many stores come and go.
  return (pageStorage ??= makeBrowserStorage())
}

function makeBrowserStorage(): OutboxStorage {
  const tabId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `t${Math.random().toString(36).slice(2)}`
  if (typeof indexedDB === "undefined") return { ...createMemoryStorage({ tabId }), durable: false }
  const real = createIndexedDbStorage(tabId)
  const fallback = createMemoryStorage({ tabId })
  let broken = false
  // One operation at a time for the whole page. Two stores opened together (a remounted screen) would otherwise
  // read the same orphaned record at once, and the one that loses the race for its lock would start with nothing.
  let chain: Promise<unknown> = Promise.resolve()
  const serial = <T,>(op: () => Promise<T>): Promise<T> => {
    const next = chain.then(op, op)
    chain = next.catch(() => undefined)
    return next
  }
  return {
    get durable() {
      return !broken
    },
    load: (account) =>
      serial(async () => {
        try {
          return await real.load(account)
        } catch {
          broken = true
          return fallback.load(account)
        }
      }),
    save: (account, record) =>
      serial(async () => {
        if (broken) return fallback.save(account, record)
        try {
          await real.save(account, record)
        } catch (e) {
          broken = true
          await fallback.save(account, record)
          throw e
        }
      }),
  }
}
