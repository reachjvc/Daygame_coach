import type { NextRequest } from "next/server"

import { countryOf } from "@/src/visits/device"

/**
 * WHICH COUNTRY THIS VISITOR CONNECTS FROM, for the quit page's prices (his ask,
 * 2026-12-22: "should preferably show it in the country of the user").
 *
 * GET -> { country: "DK" } or { country: null }
 *
 * Vercel names the country of every request's network address in
 * `x-vercel-ip-country`: no pop-up, no permission, nothing stored. The page
 * (`Loc` in src/quit/page/js/40-cost4-loc.js) asks once per visit and uses it
 * over its time-zone guess, until the person picks a country themselves. Wrong
 * behind a VPN, which is why the page shows the country and lets them change it.
 * Off Vercel (development, tests) there is no header and the answer is null.
 */
export function GET(request: NextRequest) {
  return Response.json(
    { country: countryOf(request.headers.get("x-vercel-ip-country")) },
    { headers: { "cache-control": "private, no-store" } },
  )
}
