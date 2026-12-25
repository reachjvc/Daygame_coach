import type { Metadata } from "next"

import { BackLink } from "@/components/BackLink"
import { SITE_EMAIL } from "@/src/email/sendEmail"
import { WithdrawForm } from "@/src/quit/components/WithdrawForm"
import words from "@/src/quit/data/withdraw.json"
import { ROUTES } from "@/src/shared/routes"

/** The online way out of a coaching contract (forbrugeraftaleloven § 20 a). Open to everyone, no log in. */
export const metadata: Metadata = { title: words.title, robots: { index: false } }

export default function WithdrawPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <main className="mx-auto max-w-[640px] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.5rem,env(safe-area-inset-top))]">
        <BackLink fallback={ROUTES.quit} fallbackLabel="Tools for quitting" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground" />
        <h1 className="text-2xl font-semibold leading-tight">{words.title}</h1>
        <WithdrawForm supportEmail={SITE_EMAIL} />
      </main>
    </div>
  )
}
