"use server"

import { revalidatePath } from "next/cache"

import { coachingAccess } from "@/src/coaching/access"
import { setCoachingStatus } from "@/src/db/coachingApplicationsRepo"
import { ROUTES } from "@/src/shared/routes"

/** His buttons on /admin/coaching. Reachable by a direct POST, so the account is checked here too. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const ANSWERS = ["called", "accepted", "declined"] as const

export async function answerApplication(form: FormData) {
  if (!(await coachingAccess()).owner) throw new Error("Not allowed")
  const id = String(form.get("id") ?? "")
  const status = ANSWERS.find((a) => a === form.get("status"))
  if (!UUID.test(id) || !status) throw new Error("Not an answer to an application")
  await setCoachingStatus(id, status)
  revalidatePath(ROUTES.coachingAdmin)
}
