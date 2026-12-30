"use client"

/**
 * THE HOST THAT LETS A REAL STEP PART RUN INSIDE `/plan/new` (Plans/plan-new-from-real.md, Phase 3.3).
 *
 * The real tool's twelve steps are drawn from props alone. This gives them what `NorthStarFlow` gives them:
 *  - the plan, and a `setPlan` that is safe for the day half too (a tick, a rating, a note is sent, not only shown);
 *  - the same writers (`usePlanWriters`) and reads (`usePlanReads`) that `/plan` uses, unchanged;
 *  - the account's day and timezone;
 *  - the three dialog states (`?area=`, `?goal=`, `?routine=`) kept in the address, so a reload keeps them;
 *  - the errand ribbon and its way back;
 *  - a step id to `/plan/new/s/<id>` map for every jump (`onGoToTab`, `onNext`, `goTo`).
 *
 * Nothing here draws a step: `RealStepViews.tsx` mounts the real parts with the props `NorthStarFlow` passes.
 * Two things are on purpose absent on the copy space: the review reminder (`onReminderChange` is never passed,
 * as on `/plan/sandbox`) and anything that writes outside the plan and day routes.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { NorthStarTabId, NsAccount, NsPlace, NsPlan } from "@/src/goals/types"
import type { SyncDecision } from "@/src/goals/lifePlanSync"
import { PROGRESS_COPY, REVIEW_PROMPTS, STAR_PROMPTS, STAR_WHY_ID, TAB_LABELS, stepFor } from "@/src/goals/data/northStar"
import { areaQuestionsOfPlan, asksOf, type AreaQuestion } from "@/src/goals/planSteps/planAreaQuestions"
import * as ns from "@/src/goals/northStarService"
import * as nsTrack from "@/src/goals/northStarTrackService"
import { stepTick } from "@/src/goals/dayTicks"
import { patchesBetween, recordOf } from "@/src/goals/lifePlanDayService"
import { DEFAULT_REVIEW_DAY, dueNow, type DueCard } from "@/src/goals/dueNowService"
import { getTodayInTimezone } from "@/src/shared/dateUtils"
import { PlanBasePathContext } from "@/src/goals/components/north-star/planBasePath"
import { TouchControlsContext } from "@/src/goals/components/north-star/touchControls"
import { usePlanWriters } from "@/src/goals/components/north-star/usePlanWriters"
import { usePlanReads } from "@/src/goals/components/north-star/usePlanReads"
import { AreaDialog } from "@/src/goals/components/north-star/AreaDialog"
import { AreaGoalsDialog } from "@/src/goals/components/north-star/AreaGoalsDialog"
import { ROUTES } from "@/src/shared/routes"
import { realStepRoute } from "@/src/goals/planSteps/realStepRoutes"
import { numbersFor, type PlanNumbers } from "@/src/goals/planSteps/planNumbers"
import { screenForSection, sequenceOfPlan, stepRoute, type Screen, type Sequence } from "@/src/goals/planSteps/planSequences"
import { deeperKey } from "@/src/goals/planSteps/planFacts"
import { addLineOn, moveLineTo, sorterOfPlan, sortLines, type Half } from "@/src/goals/planSteps/planSorter"
import { DeeperPromptsContext, type DeeperPrompts } from "@/src/goals/components/north-star/deeperPrompts"
import { DeeperCard, SorterCards, type SorterAsk, type SorterNotice } from "./Versions"
import { sectionOfAnchor, AREA_SECTIONS, GOAL_SECTIONS, stepOfSection, type AreaSectionId, type GoalSectionId } from "@/src/goals/planSteps/planSections"
import { usePlanNew } from "./PlanNewContext"
import { ErrandRibbon } from "../north-star/ErrandRibbon"

/** What the person came to a step to do, with the way back to where they left (NorthStarFlow's errand). */
export interface Errand {
  label: string
  tickId: string | null
  back: NorthStarTabId
  backAnchor?: string
  /** The screen (section) of a split step the person left, so the way back returns to it (`/plan/new`). */
  backSection?: string
  /** The area sheet the person left (Your 10s), reopened on the way back (`/plan/new`, his note of 4 Dec, point 3). */
  backArea?: string
  /** Set once the round trip has reached the goals screen: leaving it by any other way then ends the trip. */
  arrived?: boolean
  /** What the ribbon says instead of "From today" / "Back to today". */
  fromLabel?: string
  backLabel?: string
}

interface Session {
  errand: Errand | null
  setErrand: Dispatch<SetStateAction<Errand | null>>
  /** Somewhere to scroll once the next step has drawn. */
  anchor: string | null
  setAnchor: Dispatch<SetStateAction<string | null>>
  /** Unsaved text in the one thing box; survives a step change, gone on reload. */
  oneThingTyped: string | null
  setOneThingTyped: Dispatch<SetStateAction<string | null>>
  /** The sorter (S2, S3): a line it moved, and the lines it still asks about. They outlive a screen change. */
  sorterNotice: SorterNotice | null
  setSorterNotice: Dispatch<SetStateAction<SorterNotice | null>>
  sorterAsks: SorterAsk[]
  setSorterAsks: Dispatch<SetStateAction<SorterAsk[]>>
}

const SessionCtx = createContext<Session | null>(null)

/**
 * What outlives a step change. Each step is its own address, and the page under the layout starts over when the
 * address changes, so the errand (a jump's way back) lives here, above it, in the shell. It fetches nothing.
 */
export function RealStepSessionProvider({ children }: { children: ReactNode }) {
  const [errand, setErrand] = useState<Errand | null>(null)
  const [anchor, setAnchor] = useState<string | null>(null)
  const [oneThingTyped, setOneThingTyped] = useState<string | null>(null)
  const [sorterNotice, setSorterNotice] = useState<SorterNotice | null>(null)
  const { account } = usePlanNew()
  // A question the sorter still asks (S3) survives a reload and a screen change: nothing is written to the plan until it
  // is answered, so the typed line must not be lost meanwhile. Kept for this tab, per copy plan, cleared when answered.
  const asksKey = `plan-sorter-asks:${account}`
  const [sorterAsks, setSorterAsksState] = useState<SorterAsk[]>([])
  const asksLoaded = useRef(false)
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(asksKey)
      if (raw) setSorterAsksState(JSON.parse(raw) as SorterAsk[])
    } catch { /* storage refused: the question lives until reload */ }
    asksLoaded.current = true
  }, [asksKey])
  const setSorterAsks = useCallback<Dispatch<SetStateAction<SorterAsk[]>>>((arg) => {
    setSorterAsksState((prev) => {
      const next = typeof arg === "function" ? arg(prev) : arg
      try {
        if (next.length) window.sessionStorage.setItem(asksKey, JSON.stringify(next))
        else window.sessionStorage.removeItem(asksKey)
      } catch { /* storage refused */ }
      return next
    })
  }, [asksKey])
  const value = useMemo(
    () => ({ errand, setErrand, anchor, setAnchor, oneThingTyped, setOneThingTyped, sorterNotice, setSorterNotice, sorterAsks, setSorterAsks }),
    [errand, anchor, oneThingTyped, sorterNotice, sorterAsks, setSorterAsks],
  )
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>
}

type Writers = ReturnType<typeof usePlanWriters>
type Reads = ReturnType<typeof usePlanReads>

export interface RealStep extends Writers, Reads {
  stepId: NorthStarTabId
  plan: NsPlan
  /** The id the plan is kept under (the copy space's hidden account). */
  account: string
  /** The account's day (its timezone), never null once a step is drawn. */
  today: string
  timezone: string
  setPlan: Dispatch<SetStateAction<NsPlan>>
  /** Open a step (by any id the real tool knows, folded ones included), on one of its sections when it is split. */
  setTab: (tab: NorthStarTabId, section?: string) => void
  /** Arrive anywhere with the right dialog open; `on` makes it an errand with a way back. */
  goTo: (place: NsPlace, on?: Errand) => void
  /** Back where the errand came from (true), or just drop it (false). */
  endErrand: (go: boolean) => void
  /** Open dialogs, kept in the address: `?area=` (assessment), `?area=&goal=` (goal sheet), `?routine=`. */
  nowAreaId: string | null
  planAreaId: string | null
  nowGoalId: string | null
  openRoutineId: string | null
  setNowAreaId: (id: string | null) => void
  setPlanAreaId: (id: string | null) => void
  setNowGoalId: (id: string | null) => void
  setOpenRoutineId: (id: string | null) => void
  openAreaGoals: (areaId: string) => void
  openAreaRating: (areaId: string) => void
  /** A new version (V1-V3), not Old: the parts take the new look where they have one. */
  newVersion: boolean
  /** The questions an area sheet asks; undefined = all four (`/plan`, Old). */
  areaAsks: readonly AreaQuestion[] | undefined
  openGoalFromToday: (goalId: string) => void
  errand: Errand | null
  ribbon: ReactNode
  catalogueOpen: boolean
  setCatalogueOpen: Dispatch<SetStateAction<boolean>>
  oneThingBody: string | null
  oneThingTyped: string | null
  setOneThingTyped: Dispatch<SetStateAction<string | null>>
  planPct: ns.NsPlanProgress
  /** Every number and chip on `/plan/new`, from one rule (`planNumbers`); `planPct` is its `progress`. */
  numbers: PlanNumbers
  /** What the account knows that the plan does not (the one thing), as `NorthStarFlow` hands it to the rail and the progress. */
  nsAccount: NsAccount
  dueCards: DueCard[]
  dueWeek: DueCard | undefined
  onDueGo: (c: DueCard) => void
  onHideDue: (c: DueCard) => void
  /** The review period an address named, if any (`?period=`). */
  reviewPeriod: string | null
  /** True inside the Frame, which has its own Next: the real part hides its own step-advance button. */
  framed: boolean
  /** The screen this host draws, when it runs inside a sequence (Phase 6.2); undefined on `/plan/new/s/<step>`. */
  screen: Screen | undefined
  /** The section of the step to draw; undefined draws the whole step ("see it all", or an unsplit step). */
  section: string | undefined
  /** True when a split screen was asked to draw the whole step (`?all=1`). */
  seeAll: boolean
  /** The section of an open area sheet / goal card; undefined draws the whole sheet / card. Only inside a sequence. */
  areaSection: AreaSectionId | undefined
  goalSection: GoalSectionId | undefined
  /** Switch the open sheet's / card's section (`null` = see it all). Only set inside a sequence. */
  setAreaSection: ((next: AreaSectionId | null) => void) | undefined
  setGoalSection: ((next: GoalSectionId | null) => void) | undefined
  /** The router, for a move that is not a step jump (the Frame's Back and Next between a split step's screens). */
  router: ReturnType<typeof useRouter>
  /** Keep the review period in the address (`?period=`), beside the tab's own state. */
  setPeriodParam: (id: string | null) => void
}

const Ctx = createContext<RealStep | null>(null)

export function useRealStep(): RealStep {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useRealStep needs <RealStepHost>")
  return ctx
}

interface Q {
  area: string | null
  goal: string | null
  routine: string | null
}
const NO_Q: Q = { area: null, goal: null, routine: null }

/** The address parameters that belong to the screen, not to a sheet: kept when only a sheet opens or closes. */
const SCREEN_PARAMS = ["period", "all", "catalogue", "part"] as const

function queryOf(q: Q, keep?: URLSearchParams | null): string {
  const p = new URLSearchParams()
  // `part` (the open sheet's section) means something only while a sheet is open.
  if (keep) for (const k of SCREEN_PARAMS) { const v = keep.get(k); if (v && (k !== "part" || q.area)) p.set(k, v) }
  if (q.area) p.set("area", q.area)
  if (q.goal) p.set("goal", q.goal)
  if (q.routine) p.set("routine", q.routine)
  const s = p.toString()
  return s ? `?${s}` : ""
}

export function RealStepHost({
  stepId,
  sequence,
  framed = false,
  showRibbon = true,
  screen,
  children,
}: {
  stepId: NorthStarTabId
  /** Where a jump to a step lands: its screen in this sequence. Without one, `/plan/new/s/<step>`. */
  sequence?: Sequence
  /** The Frame around the step supplies Next, so the real part's own step-advance button is hidden. */
  framed?: boolean
  /** False when the shell around the step draws the errand ribbon itself, in its place under the step picker. */
  showRibbon?: boolean
  /** The screen of the sequence this host draws: its section decides which part of a split step shows. */
  screen?: Screen
  children: ReactNode
}) {
  const { store, timezone, account } = usePlanNew()
  const session = useContext(SessionCtx)
  if (!session) throw new Error("RealStepHost needs <RealStepSessionProvider>")
  const { errand, setErrand, setAnchor, anchor, oneThingTyped, setOneThingTyped, sorterNotice, setSorterNotice, sorterAsks, setSorterAsks } = session
  const router = useRouter()
  const search = useSearchParams()
  const plan = store.plan
  const loaded = store.loaded

  /* ---- the day-safe setPlan ---- */
  const storeRef = useRef(store)
  storeRef.current = store
  const setPlan = useCallback<Dispatch<SetStateAction<NsPlan>>>((arg) => {
    const st = storeRef.current
    let dayMoved = false
    st.update((p) => {
      const next = typeof arg === "function" ? arg(p) : arg
      if (next !== p && patchesBetween(recordOf(p), recordOf(next)).length > 0) dayMoved = true
      return next
    })
    // `update` sends the plan rows only. A tick, rating, note or reading changes the day half, which has its own
    // route: start that send now, as `NorthStarFlow`'s `setPlan` does by comparing the day record (a flush waits
    // for the plan save first, which a day sometimes needs).
    // Phase 9: move into createPlanStore.update
    if (dayMoved) void st.flush()
  }, [])

  /* ---- the account's day ---- */
  const [today, setToday] = useState<string | null>(() => getTodayInTimezone(timezone))

  /* ---- dialog state in the address ---- */
  const routeOf = useCallback((tab: NorthStarTabId, section?: string) => {
    if (!sequence) return realStepRoute(tab)
    const target = section ? screenForSection(sequence, section) : null
    return target && target.step === tab ? `${ROUTES.planNew}/${target.id}` : stepRoute(sequence, tab)
  }, [sequence])
  const live = useRef<{ stepId: NorthStarTabId; router: typeof router; q: Q; routeOf: typeof routeOf; screenSection?: string }>({ stepId, router, q: NO_Q, routeOf })
  const q: Q = { area: search.get("area"), goal: search.get("goal"), routine: search.get("routine") }
  live.current = { stepId, router, q, routeOf, screenSection: screen?.section || undefined }
  const draft = useRef<{ q: Q; touched: boolean; tab: NorthStarTabId | null; section?: string } | null>(null)
  const apply = useCallback(() => {
    const d = draft.current
    draft.current = null
    if (!d) return
    const { stepId: here, router: r, routeOf: toRoute } = live.current
    const requested = d.tab !== null
    const tab = d.tab ?? here
    // Another screen: a different step, or (in a sequence) a different section of the same step.
    const path = requested ? (toRoute(tab, d.section) ?? ROUTES.planNew) : window.location.pathname
    const moved = requested && (tab !== here || path !== window.location.pathname)
    const next: Q = moved && !d.touched ? NO_Q : d.q
    // Another screen of the same step keeps the review period; another step keeps nothing.
    const here_ = new URLSearchParams(window.location.search)
    const keep = !moved ? here_ : tab === here ? new URLSearchParams(here_.get("period") ? { period: here_.get("period") as string } : "") : null
    const href = `${path}${queryOf(next, keep)}`
    if (moved) {
      r.push(href)
      return
    }
    // The same step: only the address changes. `replaceState` and not `router.replace`, so a sheet opening is not
    // a round trip to the server (Next folds it into `useSearchParams`).
    try { window.history.replaceState(null, "", href) } catch { /* the sheet still opens next render; only the address lags */ }
  }, [])
  const queue = useCallback((edit: (d: NonNullable<typeof draft.current>) => void) => {
    const first = draft.current === null
    draft.current ??= { q: { ...live.current.q }, touched: false, tab: null }
    edit(draft.current)
    if (first) queueMicrotask(apply)
  }, [apply])
  const [catalogueOpen, setCatalogueOpen] = useState(search.get("catalogue") === "1")
  const setTab = useCallback((asked: NorthStarTabId, section?: string) => {
    if (asked === "templates") setCatalogueOpen(true)
    queue((d) => { d.tab = stepFor(asked); d.section = section })
  }, [queue])
  const setNowAreaId = useCallback((id: string | null) => queue((d) => { d.q = { ...d.q, area: id }; d.touched = true; if (!id) d.q.goal = null }), [queue])
  const setPlanAreaId = useCallback((id: string | null) => queue((d) => { d.q = { ...d.q, area: id }; d.touched = true; if (!id) d.q.goal = null }), [queue])
  const setNowGoalId = useCallback((id: string | null) => queue((d) => { d.q = { ...d.q, goal: id }; d.touched = true }), [queue])
  const setOpenRoutineId = useCallback((id: string | null) => queue((d) => { d.q = { ...d.q, routine: id }; d.touched = true }), [queue])

  const areaOpen = stepId === "now" || stepId === "recap"
  const goalsOpen = stepId === "milestones" || stepId === "systems"
  const nowAreaId = areaOpen ? q.area : null
  const planAreaId = goalsOpen ? q.area : null
  const nowGoalId = goalsOpen ? q.goal : null
  const openRoutineId = q.routine

  /* ---- sections: which part of a split step, sheet or card is drawn (Phase 6.2) ---- */
  // The Old version draws every page whole: no step sections, and the area sheet and goal card show every part.
  const split = !!screen && !sequence?.whole
  const seeAll = split && search.get("all") === "1"
  const section = split && !seeAll && screen?.section ? screen.section : undefined
  const partParam = search.get("part")
  const areaSection: AreaSectionId | undefined = !split || partParam === "all" ? undefined : ((AREA_SECTIONS as readonly string[]).includes(partParam ?? "") ? (partParam as AreaSectionId) : "area.ten")
  const goalSection: GoalSectionId | undefined = !split || partParam === "all" ? undefined : ((GOAL_SECTIONS as readonly string[]).includes(partParam ?? "") ? (partParam as GoalSectionId) : "goal.shape")
  // An address parameter changes in place: no round trip, same as a sheet opening.
  const setParam = useCallback((key: string, value: string | null) => {
    try {
      const u = new URL(window.location.href)
      if (value) u.searchParams.set(key, value)
      else u.searchParams.delete(key)
      window.history.replaceState(null, "", `${u.pathname}${u.search}`)
    } catch { /* only the address lags */ }
  }, [])
  const setAreaSection = useCallback((next: AreaSectionId | null) => setParam("part", next ?? "all"), [setParam])
  const setGoalSection = useCallback((next: GoalSectionId | null) => setParam("part", next ?? "all"), [setParam])
  const setPeriodParam = useCallback((id: string | null) => setParam("period", id), [setParam])

  /* ---- the two halves of an area, an errand, an arrival ---- */
  const goTo = useCallback((place: NsPlace, on?: Errand) => {
    queue((d) => {
      d.touched = true
      d.tab = stepFor(place.tab)
      // A link that names a place inside a split step lands on the screen that holds it.
      const anchored = sectionOfAnchor(place.anchor, STAR_PROMPTS.map((p) => p.id), STAR_WHY_ID, REVIEW_PROMPTS.map((p) => p.id))
      d.section = anchored && stepOfSection(anchored) === d.tab ? anchored : undefined
      d.q = {
        area: place.areaId ?? null,
        goal: place.goalId ?? null,
        routine: null,
      }
    })
    // Remember which screen of a split step the person leaves, so the way back lands on it.
    setErrand(on ? { ...on, backSection: on.backSection ?? live.current.screenSection } : null)
    setAnchor(place.anchor ?? null)
  }, [queue, setErrand, setAnchor])
  const endErrand = useCallback((go: boolean) => {
    setErrand((e) => {
      if (e && go) {
        queue((d) => {
          d.touched = true
          d.tab = stepFor(e.back)
          d.q = e.backArea ? { ...NO_Q, area: e.backArea } : NO_Q
          // The screen that was left, else the one that holds the element the way back names.
          const named = sectionOfAnchor(e.backAnchor, STAR_PROMPTS.map((p) => p.id), STAR_WHY_ID, REVIEW_PROMPTS.map((p) => p.id))
          const wanted = e.backSection ?? named
          d.section = wanted && stepOfSection(wanted) === d.tab ? wanted : undefined
        })
        setAnchor(e.backAnchor ?? null)
      }
      return null
    })
  }, [queue, setErrand, setAnchor])
  // A round trip from Your 10s lives on the goals screen only. Once it has arrived there, leaving by the step picker, Back,
  // Plan home or a link ends it, so its ribbon and its way back never follow the person to another step.
  useEffect(() => {
    if (!errand?.backArea) return
    if (stepId === "milestones") {
      if (!errand.arrived) setErrand({ ...errand, arrived: true })
    } else if (errand.arrived) {
      setErrand(null)
    }
  }, [errand, stepId, setErrand])

  const writers = usePlanWriters({ setPlan, today, setTab, setPlanAreaId, setNowGoalId, setOpenRoutineId })

  /* ---- the sorter (Phase 7, Q8): a line typed where it reads as the other half ---- */
  // Only inside a sequence. S1 is today's behaviour: the real writers, untouched. The Systems and Experiences screens
  // sort by the half they are; the catalogue's "write your own" and the Everything step's quick add ask for what a person
  // WANTS (their examples are wants), so they count as Experiences.
  const sorter = sorterOfPlan(plan)
  const typedHalf: Half | null = screen ? (stepId === "systems" ? "systems" : stepId === "milestones" ? "experiences" : null) : null
  const sortedAdd = useCallback(
    (base: (areaId: string, text: string) => void, half: Half | null) => {
      // Old is today's plan: it sorts as today whatever is picked.
      if (!screen || !half || sorter === "s1" || sequence?.whole) return base
      return (areaId: string, text: string) => {
        const { stay, away } = sortLines(text, half)
        if (away.length === 0) return base(areaId, text)
        if (stay.length > 0) base(areaId, stay.join("\n"))
        if (sorter === "s2") {
          base(areaId, away.join("\n"))
          setSorterNotice({ areaId, titles: away, from: half })
          return
        }
        setSorterAsks((q) => [...q, ...away.map((title): SorterAsk => ({ areaId, title, typedOn: half }))])
      }
    },
    [screen, sorter, sequence?.whole, setSorterNotice, setSorterAsks],
  )
  const guideHandlers = useMemo(
    () => (typedHalf ? { ...writers.guideHandlers, onAddDump: sortedAdd(writers.guideHandlers.onAddDump, typedHalf) } : writers.guideHandlers),
    [writers.guideHandlers, typedHalf, sortedAdd],
  )
  const boardHandlers = useMemo(
    () => ({ ...writers.boardHandlers, onAddOwn: sortedAdd(writers.boardHandlers.onAddOwn, "experiences") }),
    [writers.boardHandlers, sortedAdd],
  )
  const onQuickAdd = sortedAdd(writers.onQuickAdd, "experiences")
  const undoSorter = () => {
    const n = sorterNotice
    if (!n) return
    setPlan((p) => n.titles.reduce((acc, title) => moveLineTo(acc, n.areaId, title, n.from), p))
    setSorterNotice(null)
  }
  const answerSorter = (ask: SorterAsk, half: Half) => {
    setPlan((p) => addLineOn(p, ask.areaId, ask.title, half))
    setSorterAsks((q) => q.filter((a) => a !== ask))
  }
  const dismissSorter = useCallback(() => setSorterNotice(null), [setSorterNotice])

  /* ---- V3: the short go-deeper cards, for the areas in the season, drawn in place by the real parts ---- */
  const seq = sequence ?? sequenceOfPlan(plan)
  // A card appears once the box it follows holds three words and nobody is typing in a box, so the page does not jump
  // under the person's hands while a sentence is written.
  const typing = useTextFocus()
  const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length
  const markDeeper = (key: string, how: "no" | "opened") => setPlan((p) => ns.setAnswer(p, key, how))
  const inSeasonArea = (areaId: string) => plan.seasonAreaIds.includes(areaId)
  const starSection = section
  // What the area's second part asks, in the order the sheet asks it (the area-question choice can leave some out).
  const deeperLine = (() => {
    const asks = asksOf(areaQuestionsOfPlan(plan))
    return (["why", "stops", "values"] as const).filter((q) => asks.includes(q)).map((q) => ({ why: "Why it matters", stops: "what stops you", values: "values" })[q]).join(" · ")
  })()
  const deeperPrompts: DeeperPrompts | null = seq.prompts && screen
    ? {
        area: (areaId) => {
          const area = plan.areas.find((a) => a.id === areaId)
          const key = deeperKey("area", areaId)
          if (!area || areaSection !== "area.ten" || !inSeasonArea(areaId) || typing || words(ns.areaReview(plan, areaId).ten) < 3 || plan.answers[key]) return null
          return (
            <DeeperCard
              testId="deeper-area"
              title={`Go deeper on ${area.label}?`}
              line={deeperLine}
              openLabel="Go deeper"
              onOpen={() => { markDeeper(key, "opened"); setAreaSection("area.why") }}
              onNotNow={() => markDeeper(key, "no")}
            />
          )
        },
        // On the season's own screen, as each area is picked: the same card, the same "Not now".
        seasonArea: (areaId) => {
          const area = plan.areas.find((a) => a.id === areaId)
          const key = deeperKey("area", areaId)
          if (!area || typing || plan.answers[key]) return null
          return (
            <DeeperCard
              testId={`deeper-season-area-${areaId}`}
              title={`Go deeper on ${area.label}?`}
              line={deeperLine}
              openLabel="Go deeper"
              onOpen={() => { markDeeper(key, "opened"); router.push(`${ROUTES.planNew}/now?area=${encodeURIComponent(areaId)}&part=area.why`) }}
              onNotNow={() => markDeeper(key, "no")}
            />
          )
        },
        goal: (goalId, areaId) => {
          const goal = plan.goals.find((g) => g.id === goalId)
          const key = deeperKey("goal", goalId)
          if (!goal || goalSection !== "goal.shape" || !inSeasonArea(areaId) || typing || !goal.title.trim() || plan.answers[key]) return null
          return (
            <DeeperCard
              testId="deeper-goal"
              title="What could stop you?"
              openLabel="Write it"
              onOpen={() => { markDeeper(key, "opened"); setGoalSection("goal.stops") }}
              onNotNow={() => markDeeper(key, "no")}
            />
          )
        },
        star: () => {
          const key = deeperKey("star")
          if (starSection !== "star.vision" || typing || words(plan.northStar) < 3 || plan.answers[key]) return null
          return (
            <DeeperCard
              testId="deeper-star"
              title="What happens if you never get there?"
              openLabel="Write it"
              onOpen={() => {
                markDeeper(key, "opened")
                const box = document.getElementById(`star-${STAR_WHY_ID}`)
                box?.scrollIntoView({ behavior: "smooth", block: "center" })
                box?.focus()
              }}
              onNotNow={() => markDeeper(key, "no")}
            />
          )
        },
      }
    : null
  const decision = useMemo<SyncDecision | null>(() => (loaded ? { kind: "start-empty", revision: 0 } : null), [loaded])
  const reads = usePlanReads({ plan, setPlan, loaded, today, setToday, timezone, decision })
  const { ticks, oneThing } = reads

  // On the new versions, "Write the goals for X" from an area sheet in Your 10s is a round trip for that one area: the
  // goals open with a way back to the same sheet, and nothing else of the Experiences step comes with it (his note of
  // 4 Dec, point 3). `/plan` and the Old version move to the Experiences step, as today.
  const roundTrip = !!sequence && !sequence.whole
  const openAreaGoals = useCallback((areaId: string) => {
    if (roundTrip && live.current.stepId === "now") {
      const label = plan.areas.find((a) => a.id === areaId)?.label ?? "this area"
      goTo({ tab: "milestones", areaId }, { label: `Goals for ${label}`, tickId: null, back: "now", backArea: areaId, fromLabel: `From ${TAB_LABELS.now}`, backLabel: `Back to ${TAB_LABELS.now}` })
      return
    }
    queue((d) => { d.touched = true; d.tab = "milestones"; d.q = { area: areaId, goal: null, routine: d.q.routine } })
  }, [queue, roundTrip, goTo, plan.areas])
  const openAreaRating = useCallback((areaId: string) => {
    queue((d) => { d.touched = true; d.tab = "now"; d.q = { area: areaId, goal: null, routine: d.q.routine } })
  }, [queue])

  const day = today ?? ns.todayISO()
  const openGoalFromToday = (goalId: string) => {
    const goal = plan.goals.find((g) => g.id === goalId)
    if (!goal) return
    goTo(
      { tab: ns.isMilestone(goal) ? "milestones" : "systems", areaId: goal.areaId, goalId: goal.id },
      { label: goal.title, tickId: null, back: "today" },
    )
  }

  /* ---- the one thing, progress, Due now ---- */
  const nsAccount = useMemo<NsAccount>(() => ({ hasOneThing: !!oneThing.current }), [oneThing.current])
  const oneThingBody = oneThing.current?.body ?? null
  // One rule for every percentage, ring and chip on this page (Phase 6.5); `/plan`, and the Old version here, keep the
  // service's own.
  const whole = !!sequence?.whole
  const numbers = useMemo(() => numbersFor(whole, plan, nsAccount, day), [whole, plan, nsAccount, day])
  const planPct = numbers.progress

  const [hiddenDue, setHiddenDue] = useState<ReadonlySet<string>>(new Set())
  const dueKey = `plan-due-hidden:${account}`
  useEffect(() => {
    try { const raw = window.localStorage.getItem(dueKey); setHiddenDue(new Set(raw ? (JSON.parse(raw) as string[]) : [])) } catch { /* storage refused: nothing hidden */ }
  }, [dueKey])
  const dueCards = loaded
    ? dueNow(plan, day, {
        reviewDay: DEFAULT_REVIEW_DAY,
        hidden: hiddenDue,
        progress: {
          percent: planPct.percent,
          mostLeft: planPct.mostLeft,
          mostLeftDetail: planPct.mostLeft ? PROGRESS_COPY.detail(planPct.steps[planPct.mostLeft].parts) : "",
        },
      })
    : []
  const dueWeek = dueCards.find((c) => c.kind === "week")
  const onDueGo = (c: DueCard) => {
    if ("goalId" in c.go) { openGoalFromToday(c.go.goalId); return }
    if ("nextPlan" in c.go) { router.push(ROUTES.planNewNext); return }
    goTo({ tab: c.go.tab }, { label: c.title, tickId: null, back: "today" })
  }
  const onHideDue = (c: DueCard) => {
    const next = [...hiddenDue, c.key].slice(-60)
    setHiddenDue(new Set(next))
    try { window.localStorage.setItem(dueKey, JSON.stringify(next)) } catch { /* storage refused: hidden until reload */ }
  }

  /* ---- scroll to an anchor once the step has drawn ---- */
  useEffect(() => {
    if (!anchor || !loaded) return
    const el = document.getElementById(anchor)
    setAnchor(null)
    el?.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [anchor, stepId, loaded, setAnchor])

  /* ---- the ribbon: inside the open dialog, else on the page ---- */
  const ribbon = errand ? (
    <ErrandRibbon
      label={errand.label}
      from={errand.fromLabel}
      back={errand.backLabel}
      done={errand.tickId ? stepTick(plan, day, errand.tickId, ticks).done : null}
      onTick={() => {
        const id = errand.tickId
        if (id) setPlan((p) => nsTrack.toggleStepLogged(p, day, id))
      }}
      onBack={() => endErrand(true)}
      onDismiss={() => endErrand(false)}
    />
  ) : null

  const value: RealStep = {
    ...writers,
    guideHandlers,
    boardHandlers,
    onQuickAdd,
    ...reads,
    stepId,
    plan,
    account,
    today: day,
    timezone,
    setPlan,
    setTab,
    goTo,
    endErrand,
    nowAreaId,
    planAreaId,
    nowGoalId,
    openRoutineId,
    setNowAreaId,
    setPlanAreaId,
    setNowGoalId,
    setOpenRoutineId,
    openAreaGoals,
    openAreaRating,
    newVersion: !!sequence && !sequence.whole,
    areaAsks: sequence && !sequence.whole ? asksOf(areaQuestionsOfPlan(plan)) : undefined,
    openGoalFromToday,
    errand,
    ribbon,
    catalogueOpen,
    setCatalogueOpen,
    oneThingBody,
    oneThingTyped,
    setOneThingTyped,
    planPct,
    numbers,
    nsAccount,
    dueCards,
    dueWeek,
    onDueGo,
    onHideDue,
    reviewPeriod: search.get("period"),
    // The Old version keeps each step's own "Now … →" button, as `/plan` has it, beside the step bar.
    framed: framed && !whole,
    router,
    screen,
    section,
    seeAll,
    areaSection,
    goalSection,
    setAreaSection: split ? setAreaSection : undefined,
    setGoalSection: split ? setGoalSection : undefined,
    setPeriodParam,
  }

  const areaDialogOpen = areaOpen && !!nowAreaId
  const goalDialogOpen = goalsOpen && !!planAreaId && !!nowGoalId

  return (
    <PlanBasePathContext.Provider value={ROUTES.planNew}>
      <TouchControlsContext.Provider value>
      <DeeperPromptsContext.Provider value={deeperPrompts}>
      <Ctx.Provider value={value}>
        {showRibbon && ribbon && !areaDialogOpen && !goalDialogOpen && <div className="mb-5">{ribbon}</div>}
        {children}
        <RealStepDialogs />
        <SorterCards notice={sorterNotice} asks={sorterAsks} onUndo={undoSorter} onDismiss={dismissSorter} onAnswer={answerSorter} />
      </Ctx.Provider>
      </DeeperPromptsContext.Provider>
      </TouchControlsContext.Provider>
    </PlanBasePathContext.Provider>
  )
}

/** True while a text box or text area has the focus. */
function useTextFocus(): boolean {
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const read = () => {
      const el = document.activeElement
      setTyping(!!el && (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !["button", "checkbox", "radio", "range"].includes((el as HTMLInputElement).type))))
    }
    // After the focus has moved: `focusout` fires before the next element has it.
    const later = () => window.setTimeout(read, 0)
    document.addEventListener("focusin", read)
    document.addEventListener("focusout", later)
    read()
    return () => { document.removeEventListener("focusin", read); document.removeEventListener("focusout", later) }
  }, [])
  return typing
}

/**
 * THE DIALOGS, mounted once. The assessment sheet for one area (Your 10s, Everything) and the goal sheet (Experiences,
 * Systems) open from the address: `?area=<id>` and `?area=<id>&goal=<id>`. Drawn as `NorthStarFlow` draws them.
 */
function RealStepDialogs() {
  const r = useRealStep()
  const { plan, today, ticks, stepId } = r
  const nowArea = (stepId === "now" || stepId === "recap") && r.nowAreaId ? plan.areas.find((a) => a.id === r.nowAreaId) : undefined
  const goalArea = (stepId === "milestones" || stepId === "systems") && r.planAreaId && r.nowGoalId ? plan.areas.find((a) => a.id === r.planAreaId) : undefined
  return (
    <>
      {nowArea && (
        <AreaDialog
          area={nowArea}
          plan={plan}
          today={today}
          onAreaReview={r.reviewHandlers.onAreaReview}
          onRate={r.reviewHandlers.onRate}
          onDailyRating={r.reviewHandlers.onDailyRating}
          onUpdateArea={r.areaHandlers.onUpdateArea}
          onRemoveArea={r.areaHandlers.onRemoveArea}
          onOpenRoutine={(id) => { r.setNowAreaId(null); r.setOpenRoutineId(id); r.setTab("milestones") }}
          onSeasonFocus={r.setSeasonFocus}
          onOpenArea={(id) => r.setNowAreaId(id)}
          onGoToGoals={r.openAreaGoals}
          banner={r.ribbon}
          /* Closing IS the way back when something sent you here. */
          onClose={() => (r.errand ? r.endErrand(true) : r.setNowAreaId(null))}
          section={r.areaSection}
          onSection={r.setAreaSection}
          asks={r.areaAsks}
        />
      )}
      {goalArea && (
        <AreaGoalsDialog
          area={goalArea}
          plan={plan}
          today={today}
          ticks={ticks}
          openGoalId={r.nowGoalId}
          onOpenGoal={(id) => r.setNowGoalId(r.nowGoalId === id ? null : id)}
          goalHandlers={r.goalHandlers}
          onAddGoal={r.addGoal}
          onAddTarget={r.addTarget}
          onAddTemplate={r.addTemplate}
          onOpenRoutine={(id) => { r.setPlanAreaId(null); r.setOpenRoutineId(id) }}
          onSeasonFocus={r.setSeasonFocus}
          onOpenArea={(id) => { r.setPlanAreaId(id); r.setNowGoalId(null) }}
          onGoToRating={r.openAreaRating}
          banner={r.ribbon}
          onClose={() => {
            // On a round trip from Your 10s the goal card is part of the trip: closing it shows that area's goals again.
            if (r.errand?.backArea) return r.setNowGoalId(null)
            if (r.errand) return r.endErrand(true)
            r.setPlanAreaId(null)
            r.setNowGoalId(null)
          }}
          goalSection={r.goalSection}
          onGoalSection={r.setGoalSection}
        />
      )}
    </>
  )
}
