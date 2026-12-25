import Link from "next/link"
import { headers } from "next/headers"
import { notFound } from "next/navigation"

import { BackLink } from "@/components/BackLink"
import { coachingAccess } from "@/src/coaching/access"
import { sellerFrom } from "@/src/coaching/readiness"
import { TERMS_TITLE, termsAsText } from "@/src/coaching/terms"
import { listCoachingApplications, type StoredCoachingApplication } from "@/src/db/coachingApplicationsRepo"
import { listPaidPayments, type CoachingPayment } from "@/src/db/coachingPaymentsRepo"
import { ROUTES } from "@/src/shared/routes"

import { answerApplication } from "./actions"

/**
 * WHO APPLIED, HIS ANSWER, WHO PAID, and what is still missing before real money can come in. Only the accounts in
 * `FULL_SITE_ACCOUNTS` (his); anyone else gets "not found". Nothing is emailed by the site: "Email him" opens his own
 * mail program with the text ready.
 */
export const metadata = { title: "Coaching", robots: { index: false, follow: false } }

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Europe/Copenhagen", day: "numeric", month: "short" })
const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US")}`
const mail = (to: string, subject: string, body: string) =>
  `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

const BUTTON = "inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-semibold"
const NEXT: Record<string, { status: string; label: string }[]> = {
  new: [
    { status: "called", label: "We talked" },
    { status: "accepted", label: "Accept" },
    { status: "declined", label: "Decline" },
  ],
  called: [
    { status: "accepted", label: "Accept" },
    { status: "declined", label: "Decline" },
  ],
  accepted: [{ status: "called", label: "Undo accept" }],
  declined: [{ status: "called", label: "Undo decline" }],
}
const STATUS: Record<string, string> = { new: "New", called: "Talked", accepted: "Accepted, not paid", declined: "Declined" }

export default async function CoachingAdminPage() {
  const { owner, ready } = await coachingAccess()
  if (!owner) notFound()

  const [applications, payments] = await Promise.all([listCoachingApplications(200), listPaidPayments()])
  const host = (await headers()).get("host") ?? ""
  const payLink = `https://${host}${ROUTES.coaching}`
  // Rehearsals show only while a test key is in; real payments always otherwise.
  const shown = payments.filter((p) => p.livemode === (ready.mode !== "test"))
  const paidFor = new Map(shown.map((p) => [p.application_id, p]))
  const known = new Set(applications.map((a) => a.id))
  const alone = shown.filter((p) => !p.application_id || !known.has(p.application_id))
  const seller = sellerFrom(process.env)

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-4 text-foreground">
      <BackLink fallback={ROUTES.dashboard} fallbackLabel="Home" className="mb-2 inline-flex items-center gap-2 text-sm text-muted-foreground" />
      <h1 className="text-3xl font-bold">Coaching</h1>

      <section className="mt-3 rounded-xl border border-border bg-card p-4" data-testid="coaching-ready">
        {ready.mode === "live" && ready.open ? (
          <p className="font-semibold">Payments are on.</p>
        ) : (
          <>
            <p className="font-semibold">{ready.open ? "Test mode: no real money moves." : "Payments are off."} Still missing:</p>
            <ul className="mt-2 list-disc pl-5 text-sm">
              {ready.missing.length ? ready.missing.map((m) => <li key={m}>{m}</li>) : <li>This is not the live site.</li>}
            </ul>
          </>
        )}
        <div className="mt-2 flex gap-5 text-sm underline underline-offset-4">
          <Link href={ROUTES.terms} className="inline-flex min-h-11 items-center">
            Read the terms
          </Link>
          {ready.open && (
            <Link href={ROUTES.coaching} className="inline-flex min-h-11 items-center">
              See the pay page
            </Link>
          )}
        </div>
      </section>

      {applications.length === 0 && <p className="mt-6 text-muted-foreground">No applications yet.</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {applications.map((a) => (
          <Application key={a.id} a={a} payment={paidFor.get(a.id)} payLink={payLink} open={ready.open} paidBefore={shown.some((p) => p.user_id === a.user_id && p.application_id !== a.id)} />
        ))}
      </ul>

      {alone.length > 0 && (
        <section className="mt-6">
          <h2 className="font-semibold">Payments whose application is gone</h2>
          <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
            {alone.map((p) => (
              <li key={p.id} className="break-all">
                {p.paid_at && day(p.paid_at)} · {money(p.amount_cents)}
                {p.refunded_cents > 0 && ` · ${money(p.refunded_cents)} sent back`} · {p.stripe_payment_intent_id}
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="mt-6">
        <summary className="min-h-11 cursor-pointer text-sm font-semibold">Text of the terms, to paste into the email after someone pays</summary>
        <textarea readOnly aria-label={TERMS_TITLE} value={termsAsText(seller)} className="mt-2 h-64 w-full rounded-lg border border-border bg-card p-3 text-base" />
      </details>
    </main>
  )
}

function Application({ a, payment, payLink, open, paidBefore }: { a: StoredCoachingApplication; payment: CoachingPayment | undefined; payLink: string; open: boolean; paidBefore: boolean }) {
  const first = a.name.split(" ")[0]
  return (
    <li className="rounded-xl border border-border bg-card p-4" data-testid="coaching-application">
      <p className="font-semibold">
        {a.name} · {a.quitting}
      </p>
      <p className="text-sm text-muted-foreground">
        {day(a.created_at)} · {payment ? `Paid ${money(payment.amount_cents)}` : (STATUS[a.status] ?? a.status)}
        {payment && payment.refunded_cents > 0 && ` · ${money(payment.refunded_cents)} sent back`}
        {paidBefore && " · Paid for an earlier round"}
      </p>
      <p className="mt-2 whitespace-pre-wrap break-words">{a.why}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {a.status === "accepted" && !payment && open && (
          <a className={BUTTON} href={mail(a.email, "Your coaching", `Hi ${first},\n\nGood talking to you. You can start here (log in with this email):\n${payLink}\n`)}>
            Email him the pay link
          </a>
        )}
        {payment ? (
          <a className={BUTTON} href={mail(a.email, "We are on", `Hi ${first},\n\nYour payment is in. When can you do our first call?\n\nThe terms, for you to keep:\n\n[paste the text of the terms here]\n`)}>
            Email him
          </a>
        ) : (
          (NEXT[a.status] ?? []).map((n) => (
            <form key={n.status} action={answerApplication}>
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="status" value={n.status} />
              <button type="submit" className={BUTTON}>
                {n.label}
              </button>
            </form>
          ))
        )}
      </div>
    </li>
  )
}
