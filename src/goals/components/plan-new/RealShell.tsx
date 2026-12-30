"use client"

/**
 * THE REAL TOOL'S SHELL AROUND A STEP, on `/plan/new` (Plans/plan-new-from-real.md, Phase 4).
 *
 * `NorthStarFlow` draws more than the twelve steps: the header (way back, "start over", the title), the step picker
 * with its progress rings, the "Still to fill in" panel, "Your plan, read back", and the bar between steps. Each of
 * those lives in its own file now (`north-star/PlanHeader`, `StepPicker`, `PlanTodos`, `PlanReadBack`,
 * `PlanStepNav`), moved out unchanged; this mounts the same components, fed from the host instead of from
 * `NorthStarFlow`'s state. A pick or a Next goes to the step's screen in the active sequence (`setTab`).
 *
 * The bar at the bottom of the setup steps and the bar at the top of the daily ones are the same component
 * `NorthStarFlow` uses, with the words of the real tool: "← <previous step> · Saved to your account. · <next step> →".
 */

import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { BUILD_STEPS, TAB_LABELS, USE_STEPS } from "@/src/goals/data/northStar"
import { planHomeHref } from "@/src/goals/planSteps/planRoutes"
import { isDeepen, navLabel, screenById, stepOrder, walkPartsOf, nextScreen, prevScreen, screenRoute, screensForStep, type Screen, type Sequence } from "@/src/goals/planSteps/planSequences"
import { SECTION_TITLES } from "@/src/goals/planSteps/sectionTitles"
import type { SectionId } from "@/src/goals/planSteps/planSections"
import * as ns from "@/src/goals/northStarService"
import { planInUse } from "@/src/goals/planLanding"
import type { SyncState } from "@/src/goals/lifePlanSync"
import { ROUTES } from "@/src/shared/routes"
import { SiteHeader, sidebarOffset } from "@/components/AppFrame"
import { MobileTabBar } from "@/components/MobileTabBar"
import { PlanHeader } from "../north-star/PlanHeader"
import { StepPicker } from "../north-star/StepPicker"
import { PlanTodos } from "../north-star/PlanTodos"
import { PlanReadBack } from "../north-star/PlanReadBack"
import { PlanStepNav } from "../north-star/PlanStepNav"
import { usePlanNew } from "./PlanNewContext"
import { useRealStep } from "./RealStep"
import { useDeepenWalk } from "./deepenWalk"
import { SEQUENCE_KEY } from "@/src/goals/planSteps/planFacts"
import { StoreConflicts } from "./ui"
import { keepThisPlan } from "@/src/goals/nextPlanClient"

export function RealShell({ children, seq }: { children: ReactNode; seq?: Sequence }) {
  const r = useRealStep()
  const { store, account } = usePlanNew()
  const { plan, stepId: tab, planPct, nsAccount, numbers } = r
  const inUse = planInUse(plan)
  const siteBar = USE_STEPS.includes(tab)
  const states = numbers.states
  const progress = { ...ns.nsProgress(plan, nsAccount), done: numbers.done }

  /* ---- the picker's open/closed state, as `NorthStarFlow` keeps it ---- */
  const [railOpen, setRailOpen] = useState(!inUse)
  const [buildOpen, setBuildOpen] = useState(BUILD_STEPS.includes(tab))
  useEffect(() => { setBuildOpen(BUILD_STEPS.includes(tab)) }, [tab])
  const railToggleRef = useRef<HTMLButtonElement>(null)
  const showBuild = !inUse || buildOpen

  /* ---- "start over": the same two resets, on the copy (the banner's "Start as new" removes the whole copy) ---- */
  const [confirmReset, setConfirmReset] = useState(false)
  const clearDialogs = () => {
    r.setNowAreaId(null)
    r.setPlanAreaId(null)
    r.setNowGoalId(null)
    r.setOpenRoutineId(null)
  }
  // As on /plan: what is unsent is saved and the plan is kept under Earlier plans before anything is cleared.
  const [resetFailed, setResetFailed] = useState(false)
  const keepFirst = async () => {
    setResetFailed(false)
    const kept = (await store.flush()) && (await keepThisPlan(account))
    if (!kept) setResetFailed(true)
    return kept
  }
  const resetGoals = async () => {
    if (!(await keepFirst())) return
    r.setPlan((p) => ns.resetGoalsAndFocus(p))
    setConfirmReset(false)
    r.setPlanAreaId(null)
    r.setNowGoalId(null)
    r.setTab("focus")
  }
  const reset = async () => {
    if (!(await keepFirst())) return
    // The version being tried is a setting, not part of the plan; the days are history.
    r.setPlan((p) => ({
      ...ns.emptyNsPlan(),
      answers: Object.fromEntries(Object.entries(p.answers).filter(([id]) => id === SEQUENCE_KEY)),
      daily: p.daily, logged: p.logged, notes: p.notes, journal: p.journal, numbers: p.numbers,
    }))
    setConfirmReset(false)
    clearDialogs()
    r.setTab("star")
  }

  /* ---- what the bar says about saving, from the store's state ---- */
  const status = store.status
  const serverState: SyncState = status === "loading" ? "unknown" : status
  const unsent = status === "saving" || status === "failed"
  const serverNote = status === "failed" || status === "stale" || status === "offline" ? store.note : ""

  const dialogOpen =
    ((tab === "now" || tab === "recap") && !!r.nowAreaId) || ((tab === "milestones" || tab === "systems") && !!r.planAreaId && !!r.nowGoalId)

  /* ---- Back and Next follow the sequence's screens, so a split step's parts come one after the other ---- */
  const screen = r.screen
  // Another screen of the same step keeps the review period (`?period=`); another step starts clean.
  const go = (target: Screen) => () => {
    const keep = screen && target.step === screen.step && r.reviewPeriod ? `?period=${encodeURIComponent(r.reviewPeriod)}` : ""
    r.router.push(`${screenRoute(seq as Sequence, target)}${keep}`)
  }
  // "See it all" and back keep what is open: the review period, an open area sheet or goal card and its part.
  const search = useSearchParams()
  const seeAllQuery = (() => {
    const q = new URLSearchParams(search.toString())
    if (r.seeAll) q.delete("all")
    else q.set("all", "1")
    const text = q.toString()
    return text ? `?${text}` : ""
  })()
  const parts = screen && seq ? walkPartsOf(seq, screen) : []
  // "See it all" draws the whole step, so Back and Next leave it: before its first part, after its last.
  const prev = screen && seq ? prevScreen(seq, r.seeAll && parts.length ? parts[0] : screen) : undefined
  const next = screen && seq ? nextScreen(seq, r.seeAll && parts.length ? parts[parts.length - 1] : screen) : undefined
  let navPrev = screen && seq ? (prev ? { label: navLabel(seq, screen, prev), onGo: go(prev) } : null) : undefined
  let navNext = screen && seq ? (next ? { label: navLabel(seq, screen, next), onGo: go(next) } : null) : undefined
  // A Deepen screen reached by a jump, not from the Deepen list: Back returns to the path screen that was left, and Next
  // walks nowhere, because the Deepen list was never part of this walk (his note of 4 Dec, point 4).
  const onDeepen = !!screen && !!seq && isDeepen(seq, screen)
  const walk = useDeepenWalk(account, screen?.id ?? null, !!screen && !!seq && !onDeepen)
  const jumped = onDeepen && walk.known && !walk.viaDeepen
  if (onDeepen && !walk.known) {
    // Until it is known how the person got here, no way on is offered, so nothing appears and then moves.
    navPrev = null
    navNext = null
  } else if (jumped && seq && screen) {
    const back = walk.lastPath ? screenById(seq, walk.lastPath) : null
    // With no path screen to return to (a saved link, a new tab), Back goes to the plan home.
    navPrev = back ? { label: navLabel(seq, screen, back), onGo: go(back) } : { label: "Plan home", onGo: () => r.router.push(planHomeHref()) }
    navNext = null
  }
  // On a round trip from Your 10s (one area's goals), both buttons lead back to the area sheet that was left.
  if (r.errand?.backArea && tab === "milestones" && screen && seq) {
    const home = { label: r.errand.backLabel ?? TAB_LABELS.now, onGo: () => r.endErrand(true) }
    navPrev = home
    navNext = null
  }
  const partIndex = screen ? parts.findIndex((p) => p.id === screen.id) : -1

  const nav = (
    <PlanStepNav
      prev={navPrev}
      next={navNext}
      tab={tab}
      siteBar={siteBar}
      setTab={r.setTab}
      plan={plan}
      loaded={store.loaded}
      unsent={unsent}
      serverState={serverState}
      serverNote={serverNote}
      otherAccount={false}
      storageRefused={false}
      progress={progress}
      testIds
      wrapLabels
    />
  )

  return (
    <div className={siteBar ? sidebarOffset(false) : undefined} data-testid={`shell-${tab}`}>
      {siteBar && <SiteHeader />}
      {siteBar && nav}
      <div className={`max-w-5xl mx-auto px-6 py-10 ${siteBar ? "pb-tab-bar sm:pb-28" : "pb-28"}`}>
        <PlanHeader
          backHref={ROUTES.dashboard}
          backLabel="Home"
          confirmReset={confirmReset}
          setConfirmReset={setConfirmReset}
          onResetGoals={() => void resetGoals()}
          onReset={() => void reset()}
          failed={resetFailed}
          sandbox
        />
        <Link href={planHomeHref()} className="mb-3 inline-flex min-h-11 items-center text-[12px] text-primary hover:text-primary underline decoration-dotted underline-offset-2" data-testid="plan-home-link">
          Plan home
        </Link>
        <StoreConflicts />
        <StepPicker
          tab={tab}
          inUse={inUse}
          states={states}
          planPct={planPct}
          railOpen={railOpen}
          setRailOpen={setRailOpen}
          showBuild={showBuild}
          setBuildOpen={setBuildOpen}
          railToggleRef={railToggleRef}
          onPick={(id) => r.setTab(id)}
          order={seq ? stepOrder(seq) : undefined}
        />
        {screen && seq && onDeepen && walk.known && walk.viaDeepen && (
          <Link href={`${planHomeHref()}#deepen`} className="mb-3 inline-flex min-h-11 items-center text-[12px] text-primary underline decoration-dotted underline-offset-2" data-testid="back-to-deepen">
            Back to the Deepen list
          </Link>
        )}
        {r.ribbon && !dialogOpen && <div className="mb-5">{r.ribbon}</div>}
        {screen?.section && seq && screensForStep(seq, screen.step).length > 1 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1" data-testid="section-bar">
            <p className="text-[12px] text-muted-foreground" data-testid="section-title">
              {r.seeAll ? TAB_LABELS[screen.step] : (parts.length > 1 ? `Part ${partIndex + 1} of ${parts.length}: ` : "") + SECTION_TITLES[screen.section as SectionId]}
            </p>
            <Link
              href={`${screenRoute(seq as Sequence, screen)}${seeAllQuery}`}
              className="inline-flex min-h-11 items-center text-[12px] text-primary hover:text-primary underline decoration-dotted underline-offset-2"
              data-testid="see-it-all"
            >
              {r.seeAll ? "Back to the short screens" : "See it all on one page"}
            </Link>
          </div>
        )}
        {children}
        {/* Not under the north star on the new versions: "remove the 'still to fill in' part of this page" (his note of 4 Dec, point 1). */}
        {!(seq && !seq.whole && tab === "star") && <PlanTodos plan={plan} tab={tab} loaded={store.loaded} today={r.today} todos={numbers.chips} onGo={(t, section, areaId) => (areaId ? r.goTo({ tab: t, areaId }) : r.setTab(t, section))} />}
        <PlanReadBack plan={plan} loaded={store.loaded} today={r.today} />
      </div>
      {!siteBar && nav}
      {siteBar && <MobileTabBar force />}
    </div>
  )
}
