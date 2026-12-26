"use server"

import { revalidatePath } from "next/cache"

import { coachingAccess } from "@/src/coaching/access"
import { closeCalls } from "@/src/coaching/calls/callService"
import { closeOpenPayment } from "@/src/coaching/paymentService"
import { setCoachingStatus } from "@/src/db/coachingApplicationsRepo"
import { ROUTES } from "@/src/shared/routes"

/** His buttons on /admin/coaching. Reachable by a direct POST, so the account is checked here too. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const ANSWERS = ["called", "accepted", "declined"] as const

export async function answerApplication(form: FormData) {
  const { owner, ready } = await coachingAccess()
  if (!owner) throw new Error("Not allowed")
  const id = String(form.get("id") ?? "")
  const status = ANSWERS.find((a) => a === form.get("status"))
  if (!UUID.test(id) || !status) throw new Error("Not an answer to an application")
  await setCoachingStatus(id, status)
  if (status !== "accepted" && ready.mode) await closeOpenPayment(id, ready.mode)
  // A no: a call still ahead comes off his calendar and the man is told.
  if (status === "declined") await closeCalls(id)
  revalidatePath(ROUTES.coachingAdmin)
}
