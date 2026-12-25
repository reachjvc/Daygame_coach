import { notFound } from "next/navigation"

import { BackLink } from "@/components/BackLink"
import { SiteLink } from "@/components/SiteLink"
import { coachingAccess } from "@/src/coaching/access"
import { sellerFrom } from "@/src/coaching/readiness"
import { TERMS_TITLE, termsApproved, termsSections } from "@/src/coaching/terms"
import withdraw from "@/src/quit/data/withdraw.json"
import { ROUTES } from "@/src/shared/routes"

/**
 * The coaching terms (src/coaching/terms.json). Until the owner has approved them, only he sees them, plus anyone who
 * can open the pay page in a rehearsal. A long reading page, so it scrolls.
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
    <main className="mx-auto min-h-dvh max-w-[640px] px-4 pb-10 pt-4 text-foreground">
      <BackLink fallback={"/"} fallbackLabel="Home" className="inline-flex min-h-11 items-center gap-2 self-start text-sm text-muted-foreground" />
      <h1 className="text-2xl font-semibold leading-tight">{TERMS_TITLE}</h1>
      {!termsApproved() && <p className="mt-1 text-sm text-muted-foreground">Draft, not in use yet.</p>}
      {termsSections(seller).map((s) => (
        <section key={s.id} className="mt-6" aria-labelledby={`t-${s.id}`}>
          <h2 id={`t-${s.id}`} className="text-lg font-semibold">
            {s.heading}
          </h2>
          <ul className="mt-2 flex flex-col gap-2">
            {s.items.map((i) => (
              <li key={i} className="break-words leading-relaxed">
                {i}
              </li>
            ))}
          </ul>
          {s.id === "cancel" && (
            <SiteLink href={ROUTES.withdraw} className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">
              {withdraw.title}
            </SiteLink>
          )}
        </section>
      ))}
    </main>
  )
}
