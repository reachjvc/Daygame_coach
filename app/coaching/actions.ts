"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { coachingAccess } from "@/src/coaching/access"
import { startPayment } from "@/src/coaching/paymentService"
import { TERMS_ID } from "@/src/coaching/terms"
import { acceptedApplication } from "@/src/db/coachingApplicationsRepo"
import { ROUTES } from "@/src/shared/routes"

/**
 * "Pay": to Stripe's own page. A server action is reachable by a direct POST, so everything is checked again here:
 * payments are open for this account, the owner accepted it, and the box under these exact terms was ticked.
 */
export async function payForCoaching(form: FormData) {
  const { userId, ready } = await coachingAccess()
  if (!userId || !ready.open || !ready.mode) throw new Error("Not allowed")
  if (form.get("terms") !== TERMS_ID) redirect(`${ROUTES.coaching}?problem=terms`)
  const application = await acceptedApplication(userId)
  if (!application) throw new Error("Not allowed")

  // Next only runs an action whose Origin is this site, so it is where Stripe sends him back to.
  const origin = (await headers()).get("origin")
  let url: string | null
  try {
    if (!origin) throw new Error("no origin")
    url = await startPayment({ ...application, userId, charity: null }, ready.mode, origin)
  } catch (error) {
    console.error("Coaching payment could not start:", error instanceof Error ? error.message : "unknown")
    redirect(`${ROUTES.coaching}?problem=stripe`)
  }
  redirect(url ?? ROUTES.coaching)
}
