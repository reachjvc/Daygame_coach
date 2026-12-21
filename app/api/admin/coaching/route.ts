import { NextResponse } from "next/server"

import { listCoachingApplications } from "@/src/db/coachingApplicationsRepo"
import { isAdminRequest } from "@/src/shared/adminKey"

/** Read the free-call applications from "Talk to a coach". Gated by the admin key, like the other admin routes. */
export async function GET(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Not authorised" }, { status: 401, headers: { "cache-control": "no-store" } })
  }
  try {
    return NextResponse.json({ applications: await listCoachingApplications(200) }, { headers: { "cache-control": "no-store" } })
  } catch (error) {
    console.error("Reading coaching applications failed:", error instanceof Error ? error.message : error)
    return NextResponse.json({ error: "Could not read the applications" }, { status: 500 })
  }
}
