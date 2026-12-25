"use server"

import { revalidatePath } from "next/cache"

import { optionalUserId } from "@/src/db/auth"
import { deleteFeedback, setFeedbackStatus } from "@/src/db/feedbackRepo"
import { ROUTES } from "@/src/shared/routes"
import { isFullAccount } from "@/src/shared/siteScope"

/**
 * His two buttons on /admin/feedback. A server action is reachable by a direct POST, so each checks the account
 * itself: only the accounts in FULL_SITE_ACCOUNTS (his) may change a note.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

async function noteId(form: FormData): Promise<string> {
  if (!isFullAccount(await optionalUserId(), process.env.FULL_SITE_ACCOUNTS)) throw new Error("Not allowed")
  const id = String(form.get("id") ?? "")
  if (!UUID.test(id)) throw new Error("Not a note")
  return id
}

/** Read or not read: the form's `status` is the new one. */
export async function markFeedback(form: FormData) {
  const id = await noteId(form)
  await setFeedbackStatus(id, form.get("status") === "new" ? "new" : "done")
  revalidatePath(ROUTES.feedback)
}

export async function removeFeedback(form: FormData) {
  await deleteFeedback(await noteId(form))
  revalidatePath(ROUTES.feedback)
}
