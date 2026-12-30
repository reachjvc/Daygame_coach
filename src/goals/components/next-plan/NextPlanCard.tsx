"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { planPlaces } from "./places"

/** The way on from a season, at the top of the Season step, whether it is over or not. */
export function NextPlanCard({ sandbox = false }: { sandbox?: boolean }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4" data-testid="next-plan-card">
      <p className="text-sm text-muted-foreground">Season done? This plan is kept.</p>
      <Button asChild>
        <Link href={planPlaces(sandbox).nextHref} data-testid="next-plan-link">Start your next plan</Link>
      </Button>
    </section>
  )
}
