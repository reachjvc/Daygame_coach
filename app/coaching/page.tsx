import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import type { ReactNode } from "react"

import { BackLink } from "@/components/BackLink"
import { coachingAccess } from "@/src/coaching/access"
import { bookingOpen } from "@/src/coaching/calls/callService"
import { PayButton } from "@/src/coaching/PayButton"
import { payState } from "@/src/coaching/paymentService"
import { coachingSteps, guaranteeFor, TERMS_ID, TERMS_TICK } from "@/src/coaching/terms"
import { acceptedApplication } from "@/src/db/coachingApplicationsRepo"
import { getOffer } from "@/src/quit/offer"
import withdraw from "@/src/quit/data/withdraw.json"
import { ROUTES, withFrom } from "@/src/shared/routes"

import { payForCoaching } from "./actions"

/**
 * WHERE A MAN HE ACCEPTED PAYS (his ask, 2026-12-25). He gets this address by email after the free call. It opens only
 * while payments are set up (src/coaching/readiness.ts), and the pay button only shows to an account whose application
 * the owner accepted. One phone screen: what he gets, the price, the guarantee, one tick, pay.
 */
export const metadata = { title: "Your coaching", robots: { index: false, follow: false } }

type Search = Promise<{ [key: string]: string | string[] | undefined }>

const PROBLEMS: Record<string, string> = {
  terms: "Tick the box first.",
  stripe: "The payment page did not open. You have not been charged. Try again in a minute.",
}

function Screen({ test, title, children }: { test: boolean; title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center gap-3 px-4 py-3 [@media(max-height:600px)]:gap-2 [@media(max-height:600px)]:py-1 text-foreground">
      <BackLink fallback={ROUTES.dashboard} fallbackLabel="Home" className="inline-flex min-h-11 items-center gap-2 self-start text-sm text-muted-foreground" />
      {test && <p className="rounded-lg border border-primary px-3 py-1 text-sm">Test mode: no real money moves.</p>}
      <h1 className="text-2xl font-bold leading-tight">{title}</h1>
      {children}
    </main>
  )
}

export default async function CoachingPage({ searchParams }: { searchParams: Search }) {
  const { userId, ready } = await coachingAccess()
  if (!userId || !ready.open || !ready.mode) notFound()

  const test = ready.mode === "test"
  const application = await acceptedApplication(userId)
  if (!application) {
    return (
      <Screen test={test} title="Nothing to pay here">
        <p>Coaching starts with a free call. If we said yes on the call, log in with the email you applied with.</p>
      </Screen>
    )
  }

  const offer = getOffer()
  const state = await payState(application.id, ready.mode)
  if (state === "paid") {
    // Straight on to booking his first call; the words below are only for when booking is closed.
    if (await bookingOpen()) redirect(ROUTES.coachingCall)
    return (
      <Screen test={test} title="Paid. We are on.">
        <p>I will write to {application.email} to set up our first call. Your receipt and the terms are in the same inbox.</p>
        <Link href={withFrom(ROUTES.withdraw, ROUTES.coaching)} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
          {withdraw.title}
        </Link>
      </Screen>
    )
  }
  if (state === "refunded") {
    return (
      <Screen test={test} title="Your money is on its way back">
        <p>Your bank can take a few days to show it.</p>
      </Screen>
    )
  }
  if (state === "processing") {
    return (
      <Screen test={test} title="Your payment is being checked">
        <p>Your bank has not said yes yet. You do not need to pay again. Look back here later.</p>
      </Screen>
    )
  }

  const problem = PROBLEMS[String((await searchParams).problem ?? "")]
  return (
    <Screen test={test} title={`${offer.days} days, one to one`}>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] leading-snug">
        {coachingSteps().map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <p className="rounded-xl border border-primary/60 bg-card p-3 text-[15px] leading-snug">{guaranteeFor(application.quitting)}</p>
      <div className="flex items-center justify-between gap-3">
        <p>
          <b className="text-3xl">${offer.coachingPriceUsd}</b> <span className="text-sm text-muted-foreground">paid once</span>
        </p>
        <Link href={withFrom(ROUTES.terms, ROUTES.coaching)} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
          Read the terms
        </Link>
      </div>
      <form action={payForCoaching} className="flex flex-col gap-3">
        <label className="flex items-start gap-3 text-sm leading-snug">
          <input type="checkbox" name="terms" value={TERMS_ID} required className="mt-0.5 size-6 shrink-0 accent-primary" data-testid="coaching-terms" />
          <span>{TERMS_TICK}</span>
        </label>
        {problem && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}
        <PayButton label={`Pay $${offer.coachingPriceUsd}`} />
      </form>
    </Screen>
  )
}
