"use client"

/**
 * The plan store as screens use it: `usePlanStore()` inside `<PlanStoreProvider>`.
 *
 * The provider is where the copy space is named. It puts the page's request
 * guard in place first (every plan call then carries `?target=sandbox` and the
 * copy space's account) and only then opens the store, so no read can go out
 * unaimed. Swapping the save engine later means changing `realDeps` below.
 */

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react"
import type { NsPlan } from "@/src/goals/types"
import { fetchLifePlan, newNodeId, sendPlanChanges, startLifePlan } from "@/src/goals/lifePlanClient"
import { fetchDayRecord, saveDayCatchingUp } from "@/src/goals/lifePlanDayClient"
import { guardSandboxRequests, onAccountChanged, ACCOUNT_CHANGED_MESSAGE } from "@/src/goals/planAccount"
import { emptyNsPlan } from "@/src/goals/northStarService"
import { PLAN_AREAS, DEFAULT_RATING } from "@/src/goals/planSteps/copy/planAreas"
import { SEQUENCE_KEY, ratingAreaKey, ratingLabelsKey, ratingScaleKey } from "@/src/goals/planSteps/planFacts"
import { createPlanStore, type PlanStoreDeps } from "./createPlanStore"
import { createBrowserStorage } from "./outbox"
import type { PlanStore, PlanStoreState } from "./types"

/**
 * The plan an account with nothing starts from: the eight areas the owner picked, no routines until
 * the person adds some, and one daily rating (1 to 5) on Feeling about life. The rating's scale and
 * area have no column yet, so they are kept as the plan's own `start:` answers (`planFacts.ts`).
 */
export function newAccountPlan(): NsPlan {
  const base = emptyNsPlan()
  const seq = base.seq + 1
  return {
    ...base,
    routines: [],
    areas: PLAN_AREAS.map((a) => ({ id: a.id, label: a.label, sublabel: a.covers, color: a.color, custom: false })),
    fields: [{ id: DEFAULT_RATING.id, label: DEFAULT_RATING.question, targetId: null, kind: "number", readSourceId: null }],
    answers: {
      [ratingScaleKey(DEFAULT_RATING.id)]: String(DEFAULT_RATING.scale),
      [ratingAreaKey(DEFAULT_RATING.id)]: DEFAULT_RATING.areaId,
      [ratingLabelsKey(DEFAULT_RATING.id)]: `${DEFAULT_RATING.lowLabel}|${DEFAULT_RATING.highLabel}`,
    },
    seq,
  }
}

/**
 * "Start as new" while the Old version is tried starts where a new account on `/plan` starts: the twelve areas and
 * today's ready-made routines, with Old still picked (his note of 4 Dec, point 2: "The 'old' should be the original,
 * fully faithful"). The copy space sets the flag just before it empties the copy; it is read once.
 */
export const START_OLD_KEY = "plan-new-start-old"
export function markStartOld(): void {
  try { window.sessionStorage.setItem(START_OLD_KEY, "1") } catch { /* storage refused: it starts as V1 */ }
}
function startPlan(): NsPlan {
  let old = false
  try {
    old = typeof window !== "undefined" && window.sessionStorage.getItem(START_OLD_KEY) === "1"
  } catch { /* storage refused */ }
  if (!old) return newAccountPlan()
  const base = emptyNsPlan()
  return { ...base, answers: { ...base.answers, [SEQUENCE_KEY]: "old" } }
}
/** The flag is spent once the server has the plan it started. */
export function clearStartOld(): void {
  try { window.sessionStorage.removeItem(START_OLD_KEY) } catch { /* storage refused */ }
}

export function realDeps(account: string): PlanStoreDeps {
  return {
    account,
    fetchPlan: async () => {
      const read = await fetchLifePlan(account)
      if (read?.plan) clearStartOld()
      return read
    },
    fetchDays: () => fetchDayRecord(account),
    startPlan: () => startLifePlan(account),
    send: (changes, revision, changeId) => sendPlanChanges(changes, revision, changeId, account),
    saveDay: (patch, savePlanFirst) => saveDayCatchingUp(patch, savePlanFirst, account),
    initialPlan: startPlan,
    storage: createBrowserStorage(),
    newId: newNodeId,
    now: () => Date.now(),
    later: (fn, ms) => {
      const t = setTimeout(fn, ms)
      return () => clearTimeout(t)
    },
    events: {
      onReturn(fn) {
        const visible = () => {
          if (document.visibilityState === "visible") fn()
        }
        document.addEventListener("visibilitychange", visible)
        window.addEventListener("focus", fn)
        return () => {
          document.removeEventListener("visibilitychange", visible)
          window.removeEventListener("focus", fn)
        }
      },
      onOnline(fn) {
        window.addEventListener("online", fn)
        return () => window.removeEventListener("online", fn)
      },
      onHide(fn) {
        const hidden = () => {
          if (document.visibilityState === "hidden") fn()
        }
        document.addEventListener("visibilitychange", hidden)
        window.addEventListener("pagehide", fn)
        return () => {
          document.removeEventListener("visibilitychange", hidden)
          window.removeEventListener("pagehide", fn)
        }
      },
    },
    messages: {
      offline: "Your plan could not be reached, so nothing is saved. Reload to try again.",
      failed: "The last change is not saved yet. It is kept on this phone and sent again.",
      stale: "This plan was also changed somewhere else. Choose which version to keep.",
      notKept: "This browser cannot keep unsent changes; do not close the page until it says Saved.",
      needsLook: "A change here cannot be saved as it is. It is kept on this phone. Change something, or tap Retry.",
      parked: "Some earlier changes belong to a plan that was replaced. They are kept on this device and not sent.",
    },
  }
}

interface Ctx {
  store: PlanStore | null
}

const StoreContext = createContext<Ctx>({ store: null })

export function PlanStoreProvider({ account, children }: { account: string; children: ReactNode }) {
  const [store, setStore] = useState<PlanStore | null>(null)

  useLayoutEffect(() => {
    const undo = guardSandboxRequests(account)
    const made = createPlanStore(realDeps(account))
    setStore(made)
    return () => {
      made.dispose()
      undo()
      setStore(null)
    }
  }, [account])

  // Another sign-in in another tab: the guard's own refusal. Treated as a stale plan.
  useEffect(() => onAccountChanged(account, () => void 0), [account])

  const value = useMemo(() => ({ store }), [store])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

const loadingState: PlanStoreState = { plan: newAccountPlan(), loaded: false, status: "loading", waiting: 0, note: "", updating: false, conflicts: [], durable: true }

export interface UsePlanStore extends PlanStoreState {
  update: PlanStore["update"]
  updateDay: PlanStore["updateDay"]
  flush: PlanStore["flush"]
  retry: PlanStore["retry"]
  reload: PlanStore["reload"]
  resolveConflicts: PlanStore["resolveConflicts"]
}

export function usePlanStore(): UsePlanStore {
  const { store } = useContext(StoreContext)
  const subscribe = useCallback((l: () => void) => (store ? store.subscribe(l) : () => {}), [store])
  const snap = useSyncExternalStore(
    subscribe,
    () => (store ? store.getState() : loadingState),
    () => loadingState,
  )
  const none = useMemo(
    () => ({
      update: () => {},
      updateDay: () => {},
      flush: async () => false,
      retry: async () => false,
      reload: async () => {},
      resolveConflicts: async () => {},
    }),
    [],
  )
  return { ...snap, ...(store ?? none) }
}

export { ACCOUNT_CHANGED_MESSAGE }
