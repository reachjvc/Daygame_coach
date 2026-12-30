"use client"

/** EARLIER PLANS: every plan that is over, read only. Deleting one is its own act and asks twice. */

import Link from "next/link"
import { useEffect, useLayoutEffect, useState } from "react"
import { BackLink } from "@/components/BackLink"
import { Button } from "@/components/ui/button"
import type { NsPlan } from "@/src/goals/types"
import type { RoundSummary } from "@/src/goals/nextPlanService"
import { fetchNextPlan, fetchRound, fetchRounds, removeRound } from "@/src/goals/nextPlanClient"
import { nameEveryRequest } from "@/src/goals/planAccount"
import { readPlan } from "@/src/goals/planReading"
import { dayText } from "./dayText"
import { PLAN_NOW } from "./places"
import { OUTCOME_WORDS } from "./NextPlanFlow"

const resultOf = (r: RoundSummary) => (r.scope === "start_over" ? "Started over" : r.outcome ? OUTCOME_WORDS[r.outcome] : "")
const daysOf = (r: RoundSummary) => (r.startedOn ? `${dayText(r.startedOn)} to ${dayText(r.endedOn)}` : `Until ${dayText(r.endedOn)}`)
const nameOf = (r: RoundSummary) => r.title.trim() || "A plan without a season"

export function EarlierPlans({ account, id, baseHref, planHref, sandbox = false }: { account: string; id: string | null; baseHref: string; planHref: string; sandbox?: boolean }) {
  useLayoutEffect(() => (sandbox ? undefined : nameEveryRequest(account)), [account, sandbox])
  return (
    <main className="mx-auto min-h-svh w-full max-w-xl bg-background px-4 pb-16 pt-4">
      {id === PLAN_NOW ? <PlanNow account={account} baseHref={baseHref} /> : id ? <OnePlan account={account} id={id} baseHref={baseHref} /> : <List account={account} baseHref={baseHref} planHref={planHref} />}
    </main>
  )
}

const back = "mb-2 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
const NoAnswer = ({ onRetry }: { onRetry: () => void }) => (
  <div className="space-y-3">
    <p className="text-sm text-foreground">Your earlier plans could not be reached.</p>
    <Button onClick={onRetry}>Try again</Button>
  </div>
)

function List({ account, baseHref, planHref }: { account: string; baseHref: string; planHref: string }) {
  const [rounds, setRounds] = useState<RoundSummary[] | "loading" | "failed">("loading")
  const [asked, setAsked] = useState(0)
  useEffect(() => { void fetchRounds(account).then((r) => setRounds(r ?? "failed")) }, [account, asked])
  return (
    <>
      <BackLink fallback={planHref} fallbackLabel="Your plan" className={back} />
      <h1 className="mb-4 text-xl font-semibold text-foreground">Earlier plans</h1>
      {rounds === "loading" ? <p className="text-sm text-muted-foreground">Getting them…</p>
        : rounds === "failed" ? <NoAnswer onRetry={() => { setRounds("loading"); setAsked((n) => n + 1) }} />
        : rounds.length === 0 ? <p className="text-sm text-muted-foreground">None yet. When you start your next plan, this one is kept here.</p>
        : (
          <ul className="space-y-3">
            {rounds.map((r) => (
              <li key={r.id}>
                <Link href={`${baseHref}?id=${r.id}`} className="block rounded-xl border border-border bg-card p-4 hover:border-primary" data-testid="earlier-plan">
                  <span className="line-clamp-2 text-base font-medium text-foreground">{nameOf(r)}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{[resultOf(r), daysOf(r)].filter(Boolean).join(" · ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </>
  )
}

const PlanSections = ({ plan }: { plan: NsPlan }) => (
  <>
    {readPlan(plan).map((s) => (
      <section key={s.id} className="mt-7">
        <h2 className="border-b border-border pb-1 text-base font-semibold text-foreground">{s.title}</h2>
        <ul className="mt-2 space-y-2">
          {s.lines.map((l, i) => (
            <li key={i} className="text-sm">
              {l.label && <span className="block text-xs text-muted-foreground">{l.label}</span>}
              <span className="whitespace-pre-wrap break-words text-foreground">{l.text}{l.done ? " ✓" : ""}</span>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </>
)

/** The plan in use, to read beside the next one while that is written. Nothing here can change it. */
function PlanNow({ account, baseHref }: { account: string; baseHref: string }) {
  const [plan, setPlan] = useState<NsPlan | null | "loading" | "failed">("loading")
  const [asked, setAsked] = useState(0)
  useEffect(() => { void fetchNextPlan(account).then((r) => setPlan(r ? r.plan : "failed")) }, [account, asked])
  return (
    <>
      <BackLink fallback={baseHref} fallbackLabel="Earlier plans" className={back} />
      <h1 className="text-xl font-semibold text-foreground">Your old plan</h1>
      <p className="mt-1 text-sm text-muted-foreground">To read only. It stays as it is while you write the next one.</p>
      {plan === "loading" ? <p className="mt-4 text-sm text-muted-foreground">Getting it…</p>
        : plan === "failed" ? <NoAnswer onRetry={() => { setPlan("loading"); setAsked((n) => n + 1) }} />
        : plan && <div data-testid="plan-now"><PlanSections plan={plan} /></div>}
    </>
  )
}

function OnePlan({ account, id, baseHref }: { account: string; id: string; baseHref: string }) {
  const [got, setGot] = useState<{ round: RoundSummary; plan: NsPlan | null } | "loading" | "failed" | "gone">("loading")
  const [asked, setAsked] = useState(0)
  const [asking, setAsking] = useState<0 | 1 | 2>(0)
  const [problem, setProblem] = useState(false)
  useEffect(() => { void fetchRound(account, id).then((r) => setGot(r === undefined ? "failed" : r ?? "gone")) }, [account, id, asked])

  const remove = async () => {
    setProblem(false)
    if (await removeRound(account, id)) window.location.assign(baseHref)
    else { setProblem(true); setAsking(0) }
  }
  return (
    <>
      <BackLink fallback={baseHref} fallbackLabel="Earlier plans" className={back} />
      {got === "loading" ? <p className="text-sm text-muted-foreground">Getting it…</p>
        : got === "failed" ? <NoAnswer onRetry={() => { setGot("loading"); setAsked((n) => n + 1) }} />
        : got === "gone" ? (
          <div className="space-y-3">
            <h1 className="text-xl font-semibold text-foreground">This plan is not here</h1>
            <p className="text-sm text-muted-foreground">The link is wrong, or the plan was deleted.</p>
            <Button asChild><Link href={baseHref}>See all earlier plans</Link></Button>
          </div>
        )
        : (
          <article data-testid="earlier-plan-read">
            <h1 className="text-xl font-semibold text-foreground">{nameOf(got.round)}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{[resultOf(got.round), daysOf(got.round)].filter(Boolean).join(" · ")}</p>
            {got.round.lookBack.trim() && <p className="mt-4 whitespace-pre-wrap break-words rounded-lg border border-border bg-card p-3 text-sm text-foreground">{got.round.lookBack}</p>}
            {got.plan && <PlanSections plan={got.plan} />}
            <div className="mt-10 border-t border-border pt-4">
              {asking === 0 && <Button variant="ghost" onClick={() => setAsking(1)} data-testid="delete-plan">Delete this plan</Button>}
              {asking > 0 && (
                <div role="alert">
                  <p className="mb-2 text-sm text-foreground">{asking === 1 ? "Delete this old plan?" : "It cannot be brought back. Are you sure?"}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setAsking(0)}>Keep it</Button>
                    <Button variant="destructive" onClick={() => (asking === 1 ? setAsking(2) : void remove())} data-testid="delete-yes">{asking === 1 ? "Delete" : "Yes, delete for good"}</Button>
                  </div>
                </div>
              )}
              {problem && <p role="alert" className="mt-2 text-sm text-destructive">It was not deleted. Try again.</p>}
            </div>
          </article>
        )}
    </>
  )
}
