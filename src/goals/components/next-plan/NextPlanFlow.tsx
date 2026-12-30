"use client"

/**
 * YOUR NEXT PLAN, one question per phone screen (Plans/plan-rounds.md).
 *
 * Each question shows the old answer: keep it, or change it. Nothing here touches the plan in use. The answers are a
 * draft on the account until "Start this plan", which keeps the old plan whole and starts the next in one step.
 */

import Link from "next/link"
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { BackLink } from "@/components/BackLink"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { NsPlan } from "@/src/goals/types"
import { ONE_ANSWERS } from "@/src/goals/data/northStarStart"
import { areaReview } from "@/src/goals/northStarService"
import { MAX_BODY_LENGTH } from "@/src/goals/oneThingService"
import { newNodeId } from "@/src/goals/lifePlanClient"
import { startNextPlan } from "@/src/goals/nextPlanClient"
import { nameEveryRequest } from "@/src/goals/planAccount"
import {
  LOOK_BACK_MAX, changingAreasOf, defaultEnd, nextSteps, outcomeOf, scopeOf, seasonAreasOf, text, verdictOf, whyNotStart,
  type GoalVerdict, type NextStep, type RoundOutcome,
} from "@/src/goals/nextPlanService"
import { useNextDraft, type NextDraftState } from "./useNextDraft"
import { dayText } from "./dayText"
import { PLAN_NOW } from "./places"

const OUTCOMES: { id: RoundOutcome; label: string }[] = [
  { id: "did", label: "I did it" },
  { id: "partly", label: "Partly" },
  { id: "no", label: "Not this time" },
]
export const OUTCOME_WORDS: Record<RoundOutcome, string> = { did: "Did it", partly: "Partly", no: "Not this time" }
const VERDICTS: { id: GoalVerdict; label: string }[] = [
  { id: "keep", label: "Keep" },
  { id: "achieved", label: "Reached" },
  { id: "paused", label: "Pause" },
  { id: "dropped", label: "Drop" },
]
const SAVE_WORDS = { saved: "Saved", saving: "Saving…", failed: "Not saved yet. Kept on this device.", refused: "Too long to save. Make it shorter." }

const pill = (on: boolean) =>
  `min-h-11 rounded-lg border px-3 py-2 text-sm transition-colors ${on ? "border-primary bg-primary/20 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`

export function NextPlanFlow({ account, planHref, earlierHref, sandbox = false }: { account: string; planHref: string; earlierHref: string; sandbox?: boolean }) {
  // On the copy space the shell's own guard names the account and aims every request at the copy.
  useLayoutEffect(() => (sandbox ? undefined : nameEveryRequest(account)), [account, sandbox])
  const state = useNextDraft(account)
  const { data, draft, failed } = state
  if (failed) {
    return (
      <Plain>
        <p className="text-foreground">Your plan could not be reached.</p>
        <Button onClick={state.reload}>Try again</Button>
      </Plain>
    )
  }
  if (!data) return <Plain><p className="text-muted-foreground">Getting your plan…</p></Plain>
  if (!data.plan) {
    return (
      <Plain>
        <p className="text-foreground">You have no plan yet. Make your first one.</p>
        <Button asChild><Link href={planHref}>Open the plan</Link></Button>
      </Plain>
    )
  }
  const steps = nextSteps(data.plan, draft, data.today)
  const at = Math.max(0, steps.findIndex((s) => s.id === text(draft, "step")))
  return <Walk key="walk" {...state} plan={data.plan} today={data.today} steps={steps} at={at} planHref={planHref} earlierHref={earlierHref} account={account} />
}

function Plain({ children }: { children: ReactNode }) {
  return <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background px-6 text-center">{children}</main>
}

type WalkProps = NextDraftState & { plan: NsPlan; today: string; steps: NextStep[]; at: number; planHref: string; earlierHref: string; account: string }

function Walk(p: WalkProps) {
  const { draft, answer, steps, at, today } = p
  const step = steps[at]!
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState("")
  /** One id per draft: a second press, or one after a lost reply, starts the same plan once. */
  const startId = useRef(newNodeId())
  const go = (to: number) => { setError(""); answer({ step: steps[to]!.id }) }
  // The braces matter: newer Chrome returns a promise from scrollTo, and React would call it as a clean-up and crash.
  useEffect(() => { window.scrollTo(0, 0) }, [step.id])

  const blocked = whyNotStart(draft, today)
  const stop = step.kind === "result" && !outcomeOf(draft) ? "Pick one to go on." : step.kind === "season" && blocked?.at === "season" ? blocked.reason : ""
  const start = async () => {
    if (blocked) { go(steps.findIndex((s) => s.id === blocked.at)); return }
    setStarting(true)
    setError("")
    const saved = await p.flush()
    const out = saved ? await startNextPlan(p.account, startId.current) : { ok: false as const, reason: "Your answers are not saved yet. Your old plan is unchanged. Try again." }
    if (!out.ok) { setError(out.reason); setStarting(false); return }
    // A full load, so no page keeps showing the plan that is over.
    window.location.assign(`${p.planHref}?step=today`)
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col bg-background px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-4" data-testid={`step-${step.kind}`}>
      <div className="mb-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <BackLink fallback={p.planHref} fallbackLabel="Finish later" className="inline-flex min-h-11 items-center gap-2 hover:text-foreground" />
        {/* Its own tab, so the old plan can stay open beside this one. The draft is on the account. */}
        <a href={`${p.earlierHref}?id=${PLAN_NOW}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-foreground" data-testid="old-plan-link">See old plan</a>
        <span>{at + 1} of {steps.length}</span>
      </div>
      <Question {...p} step={step} />
      {(error || stop) && <p role={error ? "alert" : "status"} className={`mt-4 text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>{error || stop}</p>}
      <nav className="fixed inset-x-0 bottom-0 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]" aria-label="Your next plan">
        <div className="mx-auto flex h-16 max-w-xl items-center justify-between gap-3 px-4">
          <Button variant="outline" disabled={at === 0 || starting} onClick={() => go(at - 1)} data-testid="next-back">Back</Button>
          <span className="min-w-0 text-center text-xs text-muted-foreground" role="status" data-testid="draft-status" data-state={p.saving}>{SAVE_WORDS[p.saving]}</span>
          {step.kind === "review" ? (
            <Button disabled={starting} onClick={() => void start()} data-testid="start-plan">{starting ? "Starting…" : "Start this plan"}</Button>
          ) : (
            <Button disabled={stop !== ""} onClick={() => go(at + 1)} data-testid="next-go">Next</Button>
          )}
        </div>
      </nav>
    </main>
  )
}

function Title({ children, help }: { children: ReactNode; help?: string }) {
  return (
    <header className="mb-5">
      <h1 className="text-xl font-semibold text-foreground">{children}</h1>
      {help && <p className="mt-1 text-sm text-muted-foreground">{help}</p>}
    </header>
  )
}

/** The old answer, with one choice: keep it or change it. Changing starts from the old words, and they stay in sight. */
function KeepOrChange({ id, label, old, value, onChange, rows = 4 }: { id: string; label: string; old: string; value: string | undefined; onChange: (v: string | null) => void; rows?: number }) {
  if (!old.trim()) {
    return (
      <label className="block text-sm font-medium text-foreground">
        {label}
        <Textarea rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="mt-1 text-base" data-testid={`answer-${id}`} />
      </label>
    )
  }
  const changing = value !== undefined
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-foreground">{label}</h2>
        <div className="flex gap-2">
          <button type="button" aria-pressed={!changing} className={pill(!changing)} onClick={() => onChange(null)} data-testid={`keep-${id}`}>Keep</button>
          <button type="button" aria-pressed={changing} className={pill(changing)} onClick={() => { if (!changing) onChange(old) }} data-testid={`change-${id}`}>Change</button>
        </div>
      </div>
      {changing && <Textarea aria-label={label} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 max-h-48 text-base" data-testid={`answer-${id}`} />}
      <div className={`mt-2 overflow-y-auto rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground ${changing ? "max-h-20" : "max-h-36"}`} data-testid={`old-${id}`}>
        {changing && <span className="block text-xs">Old plan</span>}
        <p className="whitespace-pre-wrap break-words">{old}</p>
      </div>
    </section>
  )
}

function Areas({ plan, picked, onChange, testPrefix }: { plan: NsPlan; picked: string[]; onChange: (ids: string[]) => void; testPrefix: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {plan.areas.map((a) => {
        const on = picked.includes(a.id)
        return (
          <button key={a.id} type="button" aria-pressed={on} className={pill(on)} data-testid={`${testPrefix}-${a.id}`}
            onClick={() => onChange(on ? picked.filter((x) => x !== a.id) : [...picked, a.id])}>
            {a.label}
          </button>
        )
      })}
    </div>
  )
}

function Question({ step, plan, draft, answer, today, earlierHref }: WalkProps & { step: NextStep }) {
  const season = plan.season
  switch (step.kind) {
    case "result":
      return (
        <>
          <Title help={season?.sentence ? `“${season.sentence}”` : undefined}>How did it go?</Title>
          <div className="flex flex-wrap gap-2">
            {OUTCOMES.map((o) => (
              <button key={o.id} type="button" aria-pressed={outcomeOf(draft) === o.id} className={pill(outcomeOf(draft) === o.id)} onClick={() => answer({ outcome: o.id })} data-testid={`outcome-${o.id}`}>{o.label}</button>
            ))}
          </div>
          <label className="mt-6 block text-sm font-medium text-foreground">
            What worked, and what didn’t?
            <Textarea rows={6} maxLength={LOOK_BACK_MAX} value={text(draft, "lookBack") ?? ""} onChange={(e) => answer({ lookBack: e.target.value })} className="mt-1 max-h-60 text-base" data-testid="look-back" />
          </label>
        </>
      )
    case "scope":
      return (
        <>
          <Title help="Your old plan is kept either way.">What changes?</Title>
          <div className="space-y-3">
            {([["season", "Only the season", "Your north star and areas stay as they are."], ["whole", "The whole plan", "Go through your north star and areas too. Keep what still fits."]] as const).map(([id, label, sub]) => (
              <button key={id} type="button" aria-pressed={scopeOf(draft) === id} className={`${pill(scopeOf(draft) === id)} block w-full p-4 text-left`} onClick={() => answer({ scope: id })} data-testid={`scope-${id}`}>
                <span className="block text-base font-medium text-foreground">{label}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{sub}</span>
              </button>
            ))}
          </div>
        </>
      )
    case "star":
      return (
        <>
          <Title>Does your north star still fit?</Title>
          <KeepOrChange id="star" label="North star" old={plan.northStar} value={text(draft, "star")} onChange={(v) => answer({ star: v })} rows={6} />
        </>
      )
    case "changing":
      return (
        <>
          <Title help="Leave out an area to keep it as it is.">Which areas do you want to change?</Title>
          <Areas plan={plan} picked={changingAreasOf(draft, plan).map((a) => a.id)} onChange={(ids) => answer({ changing: ids })} testPrefix="changing" />
        </>
      )
    case "area": {
      const area = plan.areas.find((a) => a.id === step.areaId)!
      const was = areaReview(plan, area.id)
      return (
        <>
          <Title>{area.label}</Title>
          <div className="space-y-5">
            <KeepOrChange id={`ten:${area.id}`} label="What a 10 looks like" old={was.ten} value={text(draft, `ten:${area.id}`)} onChange={(v) => answer({ [`ten:${area.id}`]: v })} rows={3} />
            <KeepOrChange id={`now:${area.id}`} label="Where you are now" old={was.snapshot} value={text(draft, `now:${area.id}`)} onChange={(v) => answer({ [`now:${area.id}`]: v })} rows={3} />
          </div>
        </>
      )
    }
    case "goals":
      return (
        <>
          <Title help="Nothing is deleted. You can bring a goal back later.">{step.parts > 1 ? `What about these goals? (${step.part} of ${step.parts})` : "What about these goals?"}</Title>
          <ul className="space-y-5">
            {step.goalIds.map((id) => {
              const goal = plan.goals.find((g) => g.id === id)
              if (!goal) return null
              const verdict = verdictOf(draft, id)
              const late = goal.targetDate !== null && goal.targetDate <= today
              return (
                <li key={id} data-testid={`goal-${id}`}>
                  <p className="line-clamp-2 text-sm font-medium text-foreground">{goal.title}</p>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {VERDICTS.map((v) => (
                      <button key={v.id} type="button" aria-pressed={verdict === v.id} className={`${pill(verdict === v.id)} px-1`} onClick={() => answer({ [`goal:${id}`]: v.id === "keep" ? null : v.id })} data-testid={`goal-${id}-${v.id}`}>{v.label}</button>
                    ))}
                  </div>
                  {late && verdict === "keep" && (
                    <label className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      New date
                      <Input type="date" value={text(draft, `date:${id}`) ?? goal.targetDate ?? ""} onChange={(e) => answer({ [`date:${id}`]: e.target.value || null })} className="w-auto" data-testid={`date-${id}`} />
                    </label>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )
    case "season":
      return (
        <>
          <Title help={season?.sentence ? `Last season: “${season.sentence}”` : undefined}>What is the next season about?</Title>
          <Textarea aria-label="The next season" rows={3} maxLength={MAX_BODY_LENGTH} value={text(draft, "sentence") ?? ""} onChange={(e) => answer({ sentence: e.target.value })} placeholder="One thing, in one sentence" className="text-base" data-testid="next-sentence" />
          <label className="mt-6 block text-sm font-medium text-foreground">
            Until when?
            <Input type="date" value={text(draft, "endsOn") ?? defaultEnd(today)} onChange={(e) => answer({ endsOn: e.target.value || null })} className="mt-1 block w-auto text-base" data-testid="next-ends" />
          </label>
        </>
      )
    case "why": {
      const old = plan.answers[ONE_ANSWERS.why] ?? ""
      return (
        <>
          <Title help="A reason that still gets you going on a bad day.">Why does it matter?</Title>
          <Textarea aria-label="Why it matters" rows={5} value={text(draft, "why") ?? ""} onChange={(e) => answer({ why: e.target.value })} className="max-h-48 text-base" data-testid="next-why" />
          {old.trim() && (
            <section className="mt-5">
              <h2 className="text-sm text-muted-foreground">Last season you wrote</h2>
              <p className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground">{old}</p>
              <Button variant="outline" className="mt-2" onClick={() => answer({ why: old })} data-testid="use-old-why">Use this again</Button>
            </section>
          )}
        </>
      )
    }
    case "areas":
      return (
        <>
          <Title help="Your last ones are picked already.">Which areas does it touch?</Title>
          <Areas plan={plan} picked={seasonAreasOf(draft, plan)} onChange={(ids) => answer({ areas: ids })} testPrefix="season-area" />
        </>
      )
    case "review": {
      const goals = plan.goals.filter((g) => verdictOf(draft, g.id) !== "keep").length
      const areas = seasonAreasOf(draft, plan).map((id) => plan.areas.find((a) => a.id === id)?.label).filter(Boolean).join(", ")
      const rows = [
        ["Season", text(draft, "sentence")?.trim() || "Not written yet"],
        ["Until", dayText(text(draft, "endsOn") ?? defaultEnd(today))],
        ...(areas ? [["Areas", areas]] : []),
        ...(scopeOf(draft) === "whole" ? [["North star", text(draft, "star") === undefined ? "Kept" : "Changed"], ["Areas changed", String(changingAreasOf(draft, plan).length)]] : []),
        ...(goals > 0 ? [["Goals closed or paused", String(goals)]] : []),
      ]
      return (
        <>
          <Title>Ready to start?</Title>
          <dl className="space-y-3 rounded-xl border border-border bg-card p-4">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="line-clamp-4 break-words text-sm text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            Your old plan moves to <Link href={earlierHref} className="text-primary underline underline-offset-2">Earlier plans</Link>. Your journal and tracked days stay.
          </p>
        </>
      )
    }
  }
}
