"use client"

/**
 * THE VERSIONS TO TRY, on the copy space only (Plans/plan-new-from-real.md, Phase 7, decision T7).
 *
 * - `VersionSwitcher`: which order of screens (V1, V2, V3) and which sorter (S1, S2, S3) the copy plan is trying. Both
 *   are plan answers (`start:new:sequence`, `start:new:sorter`), so the choice survives a reload and changes no data.
 * - `DeeperCard`: the short, skippable go-deeper card of V3, drawn in place by the real parts (`DeeperPromptsContext`).
 * - `SorterCards`: what S2 ("Moved to Experiences · Undo") and S3 ("Something you do every week, or something you want
 *   to happen?") show.
 */

import { useEffect, useRef, useState } from "react"
import * as ns from "@/src/goals/northStarService"
import { SEQUENCE_KEY } from "@/src/goals/planSteps/planFacts"
import { SEQUENCES, screensForStep, sequenceOfPlan, type Screen, type Sequence } from "@/src/goals/planSteps/planSequences"
import { AREA_QUESTION_NAMES, AREA_QUESTION_SETS, areaQuestionsOfPlan, withAreaQuestions, type AreaQuestionsId } from "@/src/goals/planSteps/planAreaQuestions"
import { SECTION_SHORT } from "@/src/goals/planSteps/sectionTitles"
import { TAB_LABELS, TAB_ORDER } from "@/src/goals/data/northStar"
import type { NorthStarTabId } from "@/src/goals/types"
import { HALF_NAME, SORTERS, sorterOfPlan, withSorter, type Half, type SorterId } from "@/src/goals/planSteps/planSorter"
import { usePlanNew } from "./PlanNewContext"

const seg = (on: boolean) =>
  `inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-sm transition-colors ${
    on ? "border-primary/60 bg-primary/15 text-primary" : "border-white/10 text-muted-foreground hover:border-white/25 hover:text-foreground"
  }`

/** A screen's name in the lists: the step, and the part when the step is cut into several. */
function screenName(seq: Sequence, screen: Screen): string {
  const step = TAB_LABELS[screen.step]
  if (!screen.section || screensForStep(seq, screen.step).length < 2) return step
  return `${step}: ${SECTION_SHORT[screen.section] ?? screen.section}`
}

/** Where a step sits in a version: "1", "1-2" (cut into parts), "Deepen", or "-". */
function placeOf(seq: Sequence, step: NorthStarTabId): string {
  const on = seq.screens.map((s, i) => (s.step === step ? i + 1 : 0)).filter(Boolean)
  const off = (seq.deepen ?? []).filter((s) => s.step === step).length
  // A run of screens reads "7-11"; screens apart read "3, 5".
  const run = on.every((n, i) => i === 0 || n === on[i - 1] + 1)
  const here = on.length === 0 ? "" : on.length === 1 ? String(on[0]) : run ? `${on[0]}-${on[on.length - 1]}` : on.join(", ")
  if (here && off) return `${here} + Deepen`
  return here || (off ? "Deepen" : "-")
}

/**
 * WHAT HE IS CHOOSING BETWEEN, above every screen of the copy space (his note of 4 Dec, point 5: "i am clicking a lot
 * of the v1,v2 etc., trying to see the differences, so in the next round, lets make it more clear what i am choosing
 * between"). Three choices, each with what it changes in plain words; the screens of the chosen order and a table of
 * all four orders open in place. Nothing in the plan changes but the three answers.
 */
export function VersionSwitcher() {
  const { plan, store } = usePlanNew()
  const [showScreens, setShowScreens] = useState(false)
  const [compare, setCompare] = useState(false)
  // Folded to one line by default, so the screen under it is not pushed down on a phone; open stays open for this tab.
  const [open, setOpenState] = useState(false)
  useEffect(() => {
    try { setOpenState(window.sessionStorage.getItem("plan-versions-open") === "1") } catch { /* storage refused */ }
  }, [])
  const setOpen = (v: boolean) => {
    setOpenState(v)
    try { window.sessionStorage.setItem("plan-versions-open", v ? "1" : "0") } catch { /* storage refused */ }
  }
  if (!store.loaded) return null
  const seq = sequenceOfPlan(plan)
  const sorter = sorterOfPlan(plan)
  const questions = areaQuestionsOfPlan(plan)
  const setSequence = (id: string) => store.update((p) => ns.setAnswer(p, SEQUENCE_KEY, id))
  const setSorter = (id: SorterId) => store.update((p) => withSorter(p, id))
  const setQuestions = (id: AreaQuestionsId) => store.update((p) => withAreaQuestions(p, id))
  const qSet = AREA_QUESTION_SETS.find((q) => q.id === questions) ?? AREA_QUESTION_SETS[0]
  const summary = seq.whole ? "Trying: Old (today's plan)" : `Trying: ${seq.label} · ${qSet.label} per area · sorter ${SORTERS.find((x) => x.id === sorter)?.label}`
  if (!open) {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-xl border border-white/10 px-3 py-1" data-testid="version-switcher" role="group" aria-label="Versions to try">
        <p className="min-w-0 flex-1 text-sm text-foreground" data-testid="version-summary">{summary}</p>
        <button type="button" onClick={() => setOpen(true)} aria-expanded={false} className="inline-flex min-h-11 min-w-11 shrink-0 items-center px-1 text-xs text-primary underline decoration-dotted underline-offset-2" data-testid="version-open">
          Change or compare
        </button>
      </div>
    )
  }
  return (
    <div className="mt-2 space-y-3 rounded-xl border border-white/10 px-3 py-3" data-testid="version-switcher" role="group" aria-label="Versions to try">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-xs text-muted-foreground">You are trying three things. Each choice is saved on the copy only.</p>
        <button type="button" onClick={() => setOpen(false)} aria-expanded className="inline-flex min-h-11 min-w-11 shrink-0 items-center px-1 text-xs text-primary underline decoration-dotted underline-offset-2" data-testid="version-close">
          Fold up
        </button>
      </div>

      {/* 1. The order of screens */}
      <div>
        <p className="text-sm font-medium text-foreground">1. Order of screens</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {SEQUENCES.map((s) => (
            <button key={s.id} type="button" className={seg(s.id === seq.id)} aria-pressed={s.id === seq.id} onClick={() => setSequence(s.id)} data-testid={`version-${s.id}`}>
              {s.label}
            </button>
          ))}
        </div>
        <ul className="mt-1.5 space-y-0.5 text-xs text-muted-foreground" data-testid="version-blurb">
          {seq.changes.map((line) => <li key={line}>{line}</li>)}
        </ul>
        <div className="mt-1 flex flex-wrap gap-x-4">
          <button type="button" onClick={() => setShowScreens((v) => !v)} aria-expanded={showScreens} className="inline-flex min-h-11 items-center text-xs text-primary underline decoration-dotted underline-offset-2" data-testid="version-screens-toggle">
            {showScreens ? "Hide its screens" : `Show its screens (${seq.screens.length}${seq.deepen?.length ? ` + ${seq.deepen.length} on the Deepen list` : ""})`}
          </button>
          <button type="button" onClick={() => setCompare((v) => !v)} aria-expanded={compare} className="inline-flex min-h-11 items-center text-xs text-primary underline decoration-dotted underline-offset-2" data-testid="version-compare-toggle">
            {compare ? "Hide the comparison" : "Compare all four"}
          </button>
        </div>
        {showScreens && (
          <div className="mt-1 text-xs" data-testid="version-screens">
            <ol className="flex flex-wrap gap-1.5">
              {seq.screens.map((sc, i) => (
                <li key={sc.id} className="rounded-md border border-white/10 px-2 py-1 text-foreground"><span className="text-muted-foreground tabular-nums">{i + 1}.</span> {screenName(seq, sc)}</li>
              ))}
            </ol>
            {!!seq.deepen?.length && (
              <>
                <p className="mt-2 text-muted-foreground">On the Deepen list (plan home):</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {seq.deepen.map((sc) => <li key={sc.id} className="rounded-md border border-dashed border-white/15 px-2 py-1 text-muted-foreground">{screenName(seq, sc)}</li>)}
                </ul>
              </>
            )}
          </div>
        )}
        {compare && (
          <div className="mt-1 overflow-x-auto" data-phone-scroll data-testid="version-compare">
            <table className="w-full min-w-[20rem] text-xs">
              <caption className="pb-1 text-left text-muted-foreground">Where each step sits: its screen number on the path, or on the Deepen list.</caption>
              <thead>
                <tr className="text-muted-foreground">
                  <th scope="col" className="py-1 pr-2 text-left font-normal">Step</th>
                  {SEQUENCES.map((s) => <th key={s.id} scope="col" className={`px-1 py-1 text-left font-normal ${s.id === seq.id ? "text-primary" : ""}`}>{s.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {TAB_ORDER.map((step) => (
                  <tr key={step} className="border-t border-white/5">
                    <th scope="row" className="py-1 pr-2 text-left font-normal text-foreground">{TAB_LABELS[step]}</th>
                    {SEQUENCES.map((s) => <td key={s.id} className={`px-1 py-1 tabular-nums ${s.id === seq.id ? "text-primary" : "text-muted-foreground"}`}>{placeOf(s, step)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. The questions an area asks in Your 10s */}
      <div className="border-t border-white/10 pt-3">
        <p className="text-sm font-medium text-foreground">2. Questions per area in Your 10s</p>
        {seq.whole ? (
          <p className="mt-1 text-xs text-muted-foreground" data-testid="questions-old">Old always asks all four, as today. Pick V1, V2 or V3 to try fewer.</p>
        ) : (
          <>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {AREA_QUESTION_SETS.map((q) => (
                <button key={q.id} type="button" className={seg(q.id === questions)} aria-pressed={q.id === questions} onClick={() => setQuestions(q.id)} data-testid={`questions-${q.id}`}>
                  {q.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground" data-testid="questions-blurb">
              {`After the 10 and the rating, it asks: ${qSet.asks.map((a) => AREA_QUESTION_NAMES[a].toLowerCase()).join(", ")}. ${qSet.later}${seq.deepen?.length && !qSet.asks.includes("values") ? " On this order the Values step is on the Deepen list." : ""}`}
            </p>
          </>
        )}
      </div>

      {/* 3. The sorter */}
      <div className="border-t border-white/10 pt-3">
        <p className="text-sm font-medium text-foreground">3. A line typed on the wrong page</p>
        <p className="mt-0.5 text-xs text-muted-foreground">For example a weekly habit typed on Experiences, which belongs on Systems.</p>
        {seq.whole ? (
          <p className="mt-1 text-xs text-muted-foreground" data-testid="sorter-old">Old always does it as today: the line moves without a word.</p>
        ) : (
          <>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {SORTERS.map((s) => (
            <button key={s.id} type="button" className={seg(s.id === sorter)} aria-pressed={s.id === sorter} onClick={() => setSorter(s.id)} data-testid={`sorter-${s.id}`}>
              {s.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground" data-testid="sorter-blurb">{SORTERS.find((s) => s.id === sorter)?.blurb}</p>
          </>
        )}
      </div>
    </div>
  )
}

/** One go-deeper card: a line, one button that opens it, and "Not now". */
export function DeeperCard({ testId, title, line, openLabel, onOpen, onNotNow }: {
  testId: string
  title: string
  line?: string
  openLabel: string
  onOpen: () => void
  onNotNow: () => void
}) {
  return (
    <div className="rounded-xl border border-primary/30 bg-primary/[0.06] p-3" data-testid={testId} role="group" aria-label={title}>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {line && <p className="mt-0.5 text-xs text-muted-foreground">{line}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={onOpen} className="inline-flex min-h-11 items-center rounded-lg border border-primary/50 bg-primary/10 px-3 text-sm text-primary" data-testid={`${testId}-open`}>
          {openLabel}
        </button>
        <button type="button" onClick={onNotNow} className="inline-flex min-h-11 items-center rounded-lg border border-white/10 px-3 text-sm text-muted-foreground hover:text-foreground" data-testid={`${testId}-not-now`}>
          Not now
        </button>
      </div>
    </div>
  )
}

/** A line the sorter moved (S2). */
export interface SorterNotice {
  areaId: string
  titles: string[]
  /** The half it was typed on. */
  from: Half
}
/** A line the sorter asks about (S3). */
export interface SorterAsk {
  areaId: string
  title: string
  typedOn: Half
}

const otherHalf = (h: Half): Half => (h === "systems" ? "experiences" : "systems")

export function SorterCards({ notice, asks, onUndo, onDismiss, onAnswer }: {
  notice: SorterNotice | null
  asks: SorterAsk[]
  onUndo: () => void
  onDismiss: () => void
  onAnswer: (ask: SorterAsk, half: Half) => void
}) {
  // The notice fades by itself; a question stays until it is answered.
  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(onDismiss, 20_000)
    return () => window.clearTimeout(t)
  }, [notice, onDismiss])
  const ask = asks[0]
  const card = useRef<HTMLDivElement>(null)
  // The card sits above the bottom bar and the page is padded by the same height (the spacer), so the box that was typed in
  // can always be scrolled clear of it; if it is under the card now, scroll it up by the overlap.
  useEffect(() => {
    const el = card.current
    const box = document.activeElement
    if (!el || !box || box === document.body) return
    const over = box.getBoundingClientRect().bottom - el.getBoundingClientRect().top
    if (over > -16) window.scrollBy({ top: over + 16 })
  }, [ask, notice])
  if (!ask && !notice) return null
  return (
    <>
    <div aria-hidden className="h-44" />
    <div ref={card} className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex justify-center px-3" data-testid="sorter-card">
      {ask ? (
        <div className="pointer-events-auto w-full max-w-md rounded-xl border border-primary/40 bg-card p-3 shadow-xl" role="alertdialog" aria-label="Where does this line go?" data-testid="sorter-ask">
          <p className="break-words text-xs text-muted-foreground">{`“${ask.title}”`}</p>
          <p className="mt-1 text-sm font-medium text-foreground">Something you do every week, or something you want to happen?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => onAnswer(ask, "systems")} className="inline-flex min-h-11 items-center rounded-lg border border-primary/50 bg-primary/10 px-3 text-sm text-primary" data-testid="sorter-every-week">
              Every week
            </button>
            <button type="button" onClick={() => onAnswer(ask, "experiences")} className="inline-flex min-h-11 items-center rounded-lg border border-primary/50 bg-primary/10 px-3 text-sm text-primary" data-testid="sorter-want">
              Want it to happen
            </button>
          </div>
        </div>
      ) : (
        notice && (
          <div className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-xl border border-white/15 bg-card px-3 py-1 shadow-xl" role="status" data-testid="sorter-notice">
            <p className="min-w-0 flex-1 break-words text-sm text-foreground">
              {`Moved to ${HALF_NAME[otherHalf(notice.from)]} · `}
              <button type="button" onClick={onUndo} className="inline-flex min-h-11 items-center text-primary underline underline-offset-2" data-testid="sorter-undo">Undo</button>
              <span className="block truncate text-xs text-muted-foreground">{notice.titles.map((t) => `“${t}”`).join(", ")}</span>
            </p>
            <button type="button" onClick={onDismiss} aria-label="Close" className="inline-flex min-h-11 min-w-11 items-center justify-center text-muted-foreground">×</button>
          </div>
        )
      )}
    </div>
    </>
  )
}
