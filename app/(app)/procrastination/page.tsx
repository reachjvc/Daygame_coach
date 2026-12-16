import { redirect } from "next/navigation"
import { ROUTES } from "@/src/shared/routes"

import { createServerSupabaseClient } from "@/src/db/server"
import { ProcrastinationScreen } from "@/src/procrastination/components/ProcrastinationScreen"

export const metadata = { title: "Procrastination exploration" }

/**
 * Procrastination exploration (2026-12-16): mark each time you want to stop
 * working, with a reason, and see the Time Log task you were on. The page names
 * the account so it saves only into it.
 */
export default async function ProcrastinationPage() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?next=${ROUTES.procrastination}`)

  return <ProcrastinationScreen account={user.id} />
}
