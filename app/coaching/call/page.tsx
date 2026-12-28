import Link from "next/link"
import { notFound } from "next/navigation"

import { BackLink } from "@/components/BackLink"
import { coachingAccess } from "@/src/coaching/access"
import { callsView } from "@/src/coaching/calls/callService"
import { CallScreen } from "@/src/coaching/components/CallScreen"
import withdraw from "@/src/quit/data/withdraw.json"
import { ROUTES, withFrom } from "@/src/shared/routes"

import { bookMyCall, cancelMyCall } from "./actions"

/**
 * WHERE HE BOOKS HIS CALLS (his ask, 2026-12-26): the free one right after he applies, then the ones he paid for, as
 * far ahead as he likes. No price and no way to pay here, so the phone app may show it.
 */
export const metadata = { title: "Your call", robots: { index: false, follow: false } }

export default async function CallPage() {
  const { userId, ready } = await coachingAccess()
  if (!userId) notFound()
  const view = await callsView(userId, ready)
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.25rem,env(safe-area-inset-top))] text-foreground">
      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <BackLink fallback={ROUTES.dashboard} fallbackLabel="Home" className="inline-flex min-h-11 items-center gap-2" />
        {view.mode === "bank" && (
          <Link href={withFrom(ROUTES.withdraw, ROUTES.coachingCall)} className="inline-flex min-h-11 items-center underline underline-offset-4">
            {withdraw.title}
          </Link>
        )}
      </div>
      <div className="pt-1 [@media(min-height:700px)]:pt-[8vh]">
        <CallScreen start={view} actions={{ book: bookMyCall, cancel: cancelMyCall }} calendarHref="/api/coaching/call-file" />
      </div>
    </main>
  )
}
