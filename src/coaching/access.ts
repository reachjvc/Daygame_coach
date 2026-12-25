import { optionalUserId } from "@/src/db/auth"
import { isFullAccount } from "@/src/shared/siteScope"

import { readiness, type Readiness } from "./readiness"
import { termsApproved } from "./terms"

/** Who is asking, and whether coaching may be paid for by them right now. */
export async function coachingAccess(): Promise<{ userId: string | null; owner: boolean; ready: Readiness }> {
  const userId = await optionalUserId()
  const owner = isFullAccount(userId, process.env.FULL_SITE_ACCOUNTS)
  return { userId, owner, ready: readiness(process.env, { owner, termsApproved: termsApproved() }) }
}
