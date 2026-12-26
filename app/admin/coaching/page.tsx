import Link from "next/link"
import { headers } from "next/headers"
import { notFound } from "next/navigation"

import { BackLink } from "@/components/BackLink"
import { coachingAccess } from "@/src/coaching/access"
import { copenhagenDay } from "@/src/coaching/calls/clock"
import { COACH_ZONE } from "@/src/coaching/calls/rules"
import { callsOf, meetLink, type StoredCall } from "@/src/db/coachingCallsRepo"
import { listCoachingApplications, type StoredCoachingApplication } from "@/src/db/coachingApplicationsRepo"
import { listPaidPayments, type CoachingPayment } from "@/src/db/coachingPaymentsRepo"
import { ROUTES } from "@/src/shared/routes"

import { answerApplication } from "./actions"
import { changeCall } from "./calendar/actions"

/**
 * WHO APPLIED, HIS ANSWER, WHO PAID, and what is still missing before real money can come in. Only the accounts in
 * `FULL_SITE_ACCOUNTS` (his); anyone else gets "not found". "Email him" opens his own mail program with the
 * text ready; the receipt and the terms are sent by Stripe and the site.
 */
export const metadata = { title: "Coaching", robots: { index: false, follow: false } }

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Europe/Copenhagen", day: "numeric", month: "short" })
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: COACH_ZONE, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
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

  const [applications, payments, link] = await Promise.all([listCoachingApplications(200), listPaidPayments(), meetLink()])
  const calls = await callsOf(applications.map((a) => a.id))
  const now = new Date()
  const host = (await headers()).get("host") ?? ""
  const payLink = `https://${host}${ROUTES.coaching}`
  // Rehearsals show only while a test key is in; real payments always otherwise.
  const shown = payments.filter((p) => p.livemode === (ready.mode !== "test"))
  const paidFor = new Map(shown.map((p) => [p.application_id, p]))
  const known = new Set(applications.map((a) => a.id))
  const alone = shown.filter((p) => !p.application_id || !known.has(p.application_id))

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-4 text-foreground">
      <BackLink fallback={ROUTES.dashboard} fallbackLabel="Home" className="mb-2 inline-flex items-center gap-2 text-sm text-muted-foreground" />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Coaching</h1>
        <Link href={ROUTES.coachingCalendar} className={BUTTON} data-testid="coaching-calendar-link">
          {link ? "My hours" : "Open booking"}
        </Link>
      </div>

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
          <Application key={a.id} a={a} payment={paidFor.get(a.id)} calls={calls.filter((c) => c.application_id === a.id)} now={now} payLink={payLink} open={ready.open} paidBefore={shown.some((p) => p.user_id === a.user_id && p.application_id !== a.id)} />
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

    </main>
  )
}

function Application({ a, payment, calls, now, payLink, open, paidBefore }: { a: StoredCoachingApplication; payment: CoachingPayment | undefined; calls: StoredCall[]; now: Date; payLink: string; open: boolean; paidBefore: boolean }) {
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
      {calls.length > 0 && (
        <ul className="mt-3 flex flex-col divide-y divide-border rounded-lg border border-border">
          {calls.map((c) => (
            <CallRow key={c.id} c={c} now={now} />
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {a.status === "accepted" && !payment && open && (
          <a className={BUTTON} href={mail(a.email, "Your coaching", `Hi ${first},\n\nGood talking to you. You can start here (log in with this email):\n${payLink}\n`)}>
            Email him the pay link
          </a>
        )}
        {payment ? (
          <>
            <a className={BUTTON} href={mail(a.email, "Your coaching", `Hi ${first},\n\n`)}>
              Email him
            </a>
            {payment.refunded_cents < payment.amount_cents && <CallButton id={a.id} what="give" label="Give 1 more call" />}
          </>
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

const KIND = { free: "Free call", first: "First call", follow: "Call" }

/** One call, Copenhagen time, and the one thing he can do about it. */
function CallRow({ c, now }: { c: StoredCall; now: Date }) {
  const ahead = Date.parse(c.ends_at) > now.getTime()
  const booked = c.status === "booked"
  const state = c.status === "used" ? "cancelled too late" : c.status === "cancelled" ? "cancelled" : c.status === "returned" ? "given back" : ahead ? (copenhagenDay(new Date(c.starts_at)) === copenhagenDay(now) ? "today" : "booked") : "done"
  return (
    <li className="flex min-h-12 items-center justify-between gap-3 px-3 text-sm" data-testid="coaching-call-row">
      <span className={booked && ahead ? "font-semibold" : "text-muted-foreground"}>
        {KIND[c.kind]} · {when(c.starts_at)} · {state}
      </span>
      {booked && Date.parse(c.starts_at) > now.getTime() ? (
        <CallButton id={c.id} what="cancel" label="Cancel" small />
      ) : (booked && !ahead) || c.status === "used" ? (
        <CallButton id={c.id} what="return" label="Give back" small />
      ) : null}
    </li>
  )
}

function CallButton({ id, what, label, small = false }: { id: string; what: "cancel" | "return" | "give"; label: string; small?: boolean }) {
  return (
    <form action={changeCall}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="what" value={what} />
      <button type="submit" className={small ? "min-h-11 whitespace-nowrap underline underline-offset-4" : BUTTON}>
        {label}
      </button>
    </form>
  )
}
