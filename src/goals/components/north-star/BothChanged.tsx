"use client"

import type { DayPatch } from "@/src/db/lifePlanDayTypes"
import type { NsPlan } from "@/src/goals/types"

/** This browser's numbers for one day, in words: "Health 7 (2026-12-30)". */
export function clashWords(patch: DayPatch, plan: NsPlan): string[] {
  const named = new Map([...plan.areas, ...plan.fields].map((p) => [p.id, p.label]))
  for (const g of plan.goals) named.set(g.id, g.title)
  return Object.entries({ ...patch.ratings, ...patch.numbers }).map(([id, n]) => `${named.get(id) ?? "A number"}: ${n} (${patch.date})`)
}

/** Parts changed in this browser and on another device: which one stays. Shown on `/plan` and `/plan/new`; nothing is lost until it is answered. */
export function BothChanged({ what, onPick }: { what: string[]; onPick: (keep: "mine" | "theirs") => void }) {
  const names = [...new Set(what)]
  const shown = names.slice(0, 3)
  return (
    <section role="alert" data-testid="both-changed" className="mb-5 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3">
      <p className="text-sm text-foreground">You changed this here and on another device:</p>
      <ul className="mt-1 space-y-0.5 text-sm text-foreground">
        {shown.map((n) => <li key={n} className="break-words">{n}</li>)}
        {names.length > shown.length && <li>and {names.length - shown.length} more</li>}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" data-testid="keep-mine" onClick={() => onPick("mine")} className="min-h-11 rounded-lg border border-primary bg-primary/20 px-4 text-sm text-foreground">
          Keep what I wrote here
        </button>
        <button type="button" data-testid="keep-theirs" onClick={() => onPick("theirs")} className="min-h-11 rounded-lg border border-border px-4 text-sm text-muted-foreground hover:text-foreground">
          Keep the other one
        </button>
      </div>
    </section>
  )
}
