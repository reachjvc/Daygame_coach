import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ROUTES } from "@/src/shared/routes"

export const metadata: Metadata = { title: "Not in the app" }

/**
 * WHERE THE PHONE APP SENDS A PAGE THAT SELLS, SHOWS PRICES OR NEEDS A PAID PLAN
 * (src/native/appGate.ts, Plans/app.md "Selling").
 *
 * Deliberately bare. Apple and Google forbid an app from pointing the user to
 * buy elsewhere, so this screen has no price, no plan, no website link and no
 * word about paying: only a way back Home. tests/unit/native/appPaidPages.test.ts
 * keeps it that way.
 */
export default function WebOnlyPage() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-[480px] flex-col items-start justify-center gap-4 px-4 py-10">
      <h1 className="text-2xl font-semibold leading-tight">This part lives on the website for now.</h1>
      <Button asChild className="min-h-11">
        <Link href={ROUTES.dashboard}>Back to Home</Link>
      </Button>
    </main>
  )
}
