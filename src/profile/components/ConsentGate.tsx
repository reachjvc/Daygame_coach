import type { ReactNode } from "react"

import { checkSignIn } from "@/src/db/authResilience"
import { standingConsents } from "@/src/db/consentRepo"
import { createServerSupabaseClient } from "@/src/db/supabase"
import { ConsentAskLazy } from "./ConsentAskLazy"

/**
 * ONE ASK, ONCE, FOR ACCOUNTS MADE BEFORE THE SIGN-UP BOX EXISTED
 * (Plans/save-with-consent.md: "ask current accounts once at their next login").
 *
 * What people enter in the site's tools can be health, habit and dating
 * information (GDPR Article 9), which we may keep only with an explicit yes.
 * New accounts give it on the sign-up page. A signed-in account without a
 * standing "tools" yes sees the ask instead of the page, until it ticks the
 * box. The layout persists across page changes, so this runs once per full
 * page load.
 *
 * Fails open: if the account or its yes cannot be read, the page shows. The
 * proxy owns who may enter; this only asks.
 */
export async function ConsentGate({ children }: { children: ReactNode }) {
  let userId: string | null = null
  try {
    const check = await checkSignIn(await createServerSupabaseClient())
    if (check.state === "signed-in") userId = check.user.id
  } catch {
    userId = null
  }
  if (!userId) return children
  try {
    if ((await standingConsents(userId)).has("tools")) return children
  } catch (error) {
    console.error("Could not read the account's yes:", error instanceof Error ? error.message : "unknown")
    return children
  }
  return <ConsentAskLazy />
}
