import type { Metadata } from "next"
import Link from "next/link"
import { BackLink } from "@/components/BackLink"
import { Button } from "@/components/ui/button"
import { BRAND } from "@/src/shared/brand"
import { ROUTES } from "@/src/shared/routes"

export const metadata: Metadata = { title: "Delete your account" }

/**
 * HOW TO DELETE YOUR ACCOUNT, open to everyone (Plans/app.md, step 5b).
 *
 * Google Play asks for a web address, entered in the store's data-safety form,
 * where a person can delete their account without the app. This is it: the
 * steps, and a log-in button that lands on You, where the button is
 * (src/account/components/DeleteAccountCard.tsx).
 */
export default function DeleteAccountPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <main className="mx-auto max-w-[640px] px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
        {/* min-h-11: a finger-sized back link (44px), like /privacy's own; the shared default is text-height. */}
        <BackLink
          fallback="/privacy"
          fallbackLabel="Privacy"
          className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        />
        <h1 className="mt-1 text-2xl font-semibold leading-tight">Delete your {BRAND.name} account</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          You can delete your account yourself, in the app or on this website. It takes a minute.
        </p>
        <ol className="mt-6 flex list-decimal flex-col gap-2 pl-5 leading-relaxed">
          <li>Log in.</li>
          <li>Open You (the person icon at the bottom), then Profile.</li>
          <li>Tap Delete my account, type DELETE and confirm.</li>
        </ol>
        <h2 className="mt-8 text-lg font-semibold">What is deleted</h2>
        <p className="mt-2 leading-relaxed">
          Your account and everything in it, at once: your quit record, Time Log, plan, notes and answers. A
          running subscription ends at the same moment, with no refund for days already paid. Crash reports stay, without your name. Encrypted backup
          copies of our database made before you deleted may still hold your data. If a copy is ever put back, your
          account is deleted again: we keep only a list of deleted account numbers, with the day, and no name or email.
        </p>
        <Button asChild className="mt-8 min-h-11">
          <Link href={`/auth/login?next=${encodeURIComponent(ROUTES.settings)}`}>Log in to delete</Link>
        </Button>
      </main>
    </div>
  )
}
