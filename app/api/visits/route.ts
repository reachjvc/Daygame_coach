import type { NextRequest } from "next/server"

import { optionalUserId } from "@/src/db/auth"
import { addVisitSteps } from "@/src/db/siteVisitsRepo"
import { addressOf, fromThisSite, readCapped } from "@/src/quit/requestRules"
import { hasFullCookie, hasSwitchCookie, isFullAccount } from "@/src/shared/siteScope"
import { countryOf, deviceOf, isRobot } from "@/src/visits/device"
import { VISITS_MAX_BYTES, parseVisitBatch } from "@/src/visits/events"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * THE VISITOR COUNT: steps of one anonymous visit (src/visits/events.ts says what a batch may hold).
 *
 * Always answers 204, whatever happens, so a page never waits on it or shows an error. Not stored:
 * - anything but the live site (his PC's servers and the test servers also reach the live or test database);
 * - robots and automated browsers (our own live checks among them);
 * - the owner and the accounts in `FULL_SITE_ACCOUNTS` (his own walks would skew every number);
 * - a batch that does not pass the check, or past 120 batches a minute from one network address.
 * The address is used for that limit in memory and never stored; nor is the browser string.
 */

const NOTHING = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } })
const BATCHES_PER_ADDRESS_PER_MINUTE = 120

export async function POST(request: NextRequest) {
  if (fromThisSite(request, VISITS_MAX_BYTES)) return NOTHING()
  if (process.env.VERCEL_ENV !== "production") return NOTHING()

  const ua = request.headers.get("user-agent")
  if (isRobot(ua)) return NOTHING()
  if (!checkRateLimit(`visits:${addressOf(request)}`, BATCHES_PER_ADDRESS_PER_MINUTE, 60_000).allowed) return NOTHING()

  const text = await readCapped(request, VISITS_MAX_BYTES)
  if (!text) return NOTHING()
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return NOTHING()
  }
  const batch = parseVisitBatch(body)
  if (!batch) return NOTHING()

  try {
    // The owner's browsers carry the whole-site mark, or the switch's while he looks at the visitor's view.
    const cookies = request.headers.get("cookie") ?? ""
    if (hasFullCookie(cookies) || hasSwitchCookie(cookies)) return NOTHING()
    // Only a signed-in caller can be the owner; asking the login service costs a round trip, so only then.
    const signedIn = request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"))
    if (signedIn && isFullAccount(await optionalUserId(), process.env.FULL_SITE_ACCOUNTS)) return NOTHING()
    await addVisitSteps(batch, { device: deviceOf(ua), country: countryOf(request.headers.get("x-vercel-ip-country")) })
  } catch (error) {
    console.error("Could not add visit steps:", error instanceof Error ? error.message : error)
  }
  return NOTHING()
}
