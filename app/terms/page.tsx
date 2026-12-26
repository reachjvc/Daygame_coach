import { ChevronDown } from "lucide-react"
import { notFound } from "next/navigation"

import { BackLink } from "@/components/BackLink"
import { SiteLink } from "@/components/SiteLink"
import { coachingAccess } from "@/src/coaching/access"
import { sellerFrom } from "@/src/coaching/readiness"
import {
  TERMS_FORM_NOTE,
  TERMS_FULL_HEADING,
  TERMS_SAFETY,
  TERMS_TITLE,
  termsApproved,
  termsSections,
  termsSummary,
} from "@/src/coaching/terms"
import withdraw from "@/src/quit/data/withdraw.json"
import { ROUTES } from "@/src/shared/routes"

/**
 * The coaching terms (src/coaching/terms.json). Until the owner has approved them, only he sees them, plus anyone who
 * can open the pay page in a rehearsal. The short version fills the first phone screen; under it, each part of the
 * full text is a row that opens on a tap.
 */
export const metadata = { title: "Coaching terms" }

export default async function TermsPage() {
  const seller = sellerFrom(process.env)
  const complete = seller.name && seller.address && seller.cvr && seller.phone
  if (!termsApproved() || !complete) {
    const { owner, ready } = await coachingAccess()
    if (!owner && !ready.open) notFound()
  }
  return (
    <main className="mx-auto min-h-dvh max-w-[640px] px-4 pb-10 pt-2 text-foreground">
      <BackLink fallback={"/"} fallbackLabel="Home" className="inline-flex min-h-11 items-center gap-2 self-start text-sm text-muted-foreground" />
      <h1 className="text-2xl font-bold leading-tight">{TERMS_TITLE}</h1>
      {!termsApproved() && <p className="mt-1 text-sm text-muted-foreground">Draft, not in use yet.</p>}

      <div className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card px-4">
        {termsSummary(seller).map((s) => (
          <section key={s.id} className="py-3" aria-labelledby={`s-${s.id}`}>
            <h2 id={`s-${s.id}`} className="text-sm text-muted-foreground">
              {s.heading}
            </h2>
            <p className="text-lg font-semibold leading-snug">{s.lead}</p>
            <ul className="mt-1 flex flex-col gap-1 text-[15px] leading-snug">
              {s.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
            {s.id === "back" && (
              <SiteLink href={ROUTES.withdraw} className="-mb-2 inline-flex min-h-11 items-center text-[15px] text-primary underline underline-offset-4">
                {withdraw.title}
              </SiteLink>
            )}
          </section>
        ))}
      </div>
      <p className="mt-3 text-sm leading-snug text-muted-foreground">{TERMS_SAFETY}</p>

      <h2 className="mt-6 text-lg font-semibold">{TERMS_FULL_HEADING}</h2>
      <div className="mt-2 divide-y divide-border border-y border-border">
        {termsSections(seller).map((s) => (
          <details key={s.id} className="group">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              {s.heading}
              <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="pb-4 text-[15px] leading-relaxed">
              {s.id === "form" && <p className="mb-3 text-muted-foreground">{TERMS_FORM_NOTE}</p>}
              <ul className="flex flex-col gap-2">
                {s.items.map((i) => (
                  <li key={i} className="break-words">
                    {i}
                  </li>
                ))}
              </ul>
            </div>
          </details>
        ))}
      </div>
    </main>
  )
}
