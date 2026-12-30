import { createServerSupabaseClient } from "@/src/db/server"
import { EarlierPlans } from "@/src/goals/components/next-plan/EarlierPlans"
import { ROUTES } from "@/src/shared/routes"

export const metadata = { title: "Earlier plans" }

export default async function EarlierPlansPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { id } = await searchParams
  return <EarlierPlans key={`${user.id}:${id ?? ""}`} account={user.id} id={id ?? null} baseHref={ROUTES.planEarlier} planHref={ROUTES.plan} />
}
