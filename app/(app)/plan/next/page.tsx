import { createServerSupabaseClient } from "@/src/db/server"
import { NextPlanFlow } from "@/src/goals/components/next-plan/NextPlanFlow"
import { ROUTES } from "@/src/shared/routes"

export const metadata = { title: "Your next plan" }

/** The next plan, written as a draft on the account (Plans/plan-rounds.md). */
export default async function NextPlanPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  return <NextPlanFlow key={user.id} account={user.id} planHref={ROUTES.plan} earlierHref={ROUTES.planEarlier} />
}
