"use client"

import { ROUTES } from "@/src/shared/routes"
import { usePlanNew } from "../plan-new/PlanNewContext"
import { NextPlanFlow } from "./NextPlanFlow"
import { EarlierPlans } from "./EarlierPlans"

/** The next plan and the earlier ones on the copy space: the shell knows the copy's account. */
export function NextPlanOnTheCopy() {
  const { account } = usePlanNew()
  return <NextPlanFlow account={account} sandbox planHref={ROUTES.planNew} earlierHref={ROUTES.planNewEarlier} />
}

export function EarlierPlansOnTheCopy({ id }: { id: string | null }) {
  const { account } = usePlanNew()
  return <EarlierPlans key={id ?? ""} account={account} id={id} sandbox baseHref={ROUTES.planNewEarlier} planHref={ROUTES.planNew} />
}
