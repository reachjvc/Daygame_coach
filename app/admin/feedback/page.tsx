import Link from "next/link"
import { notFound } from "next/navigation"

import { BackLink } from "@/components/BackLink"
import { optionalUserId } from "@/src/db/auth"
import { readFeedback, type StoredFeedback } from "@/src/db/feedbackRepo"
import { FEEDBACK_KINDS, KIND_LABELS, type FeedbackKind } from "@/src/feedback/note"
import { ROUTES } from "@/src/shared/routes"
import { isFullAccount } from "@/src/shared/siteScope"

import { markFeedback, removeFeedback } from "./actions"

/**
 * WHAT VISITORS SENT FROM THE FEEDBACK FLAG (his pick, 2026-12-25: "a page on the site I check"). Newest first; new
 * ones on top until he marks them read. Only the accounts in `FULL_SITE_ACCOUNTS` (his) can open it; anyone else
 * gets "not found" (the proxy refuses them first, this is the second lock). The flag: public/feedback.js.
 */

export const metadata = { title: "Feedback", robots: { index: false, follow: false } }

type Search = Promise<{ [key: string]: string | string[] | undefined }>

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/Copenhagen", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

const label = (kind: string | null) => (kind && (FEEDBACK_KINDS as readonly string[]).includes(kind) ? KIND_LABELS[kind as FeedbackKind] : null)

export default async function FeedbackPage({ searchParams }: { searchParams: Search }) {
  if (!isFullAccount(await optionalUserId(), process.env.FULL_SITE_ACCOUNTS)) notFound()

  const all = (await searchParams).show === "all"
  const notes = await readFeedback()
  const fresh = notes.filter((n) => n.status === "new")
  const shown = all ? notes : fresh

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-4 text-foreground">
      <BackLink fallback={ROUTES.dashboard} fallbackLabel="Home" className="mb-2 inline-flex items-center gap-2 text-sm text-muted-foreground" />
      <h1 className="text-3xl font-bold">Feedback</h1>
      <nav className="mt-3 flex flex-wrap gap-2" aria-label="Which notes">
        <Link href={ROUTES.feedback} className={`rounded-full border px-4 py-2 text-sm font-semibold ${all ? "border-border" : "border-primary bg-primary text-primary-foreground"}`}>
          New ({fresh.length})
        </Link>
        <Link href={`${ROUTES.feedback}?show=all`} className={`rounded-full border px-4 py-2 text-sm font-semibold ${all ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
          All ({notes.length})
        </Link>
      </nav>

      {shown.length === 0 && (
        <p className="mt-6 text-muted-foreground" data-testid="feedback-empty">
          {all ? "No feedback yet." : "Nothing new. Every note is read."}
        </p>
      )}
      <ul className="mt-4 flex flex-col gap-3" data-testid="feedback-list">
        {shown.map((n) => <Note key={n.id} n={n} />)}
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">Notes are deleted a year after they came in.</p>
    </main>
  )
}

function Note({ n }: { n: StoredFeedback }) {
  const kind = label(n.kind)
  const where = [n.path, n.screen ? `“${n.screen}”` : null].filter(Boolean).join(" · ")
  const device = [n.device, n.width && n.height ? `${n.width}×${n.height}` : null, n.from_app ? "in the app" : null, n.user_id ? "signed in" : "not signed in"]
    .filter(Boolean)
    .join(" · ")
  return (
    <li className={`rounded-xl border p-4 ${n.status === "new" ? "border-primary/60 bg-card" : "border-border bg-card/50"}`} data-testid="feedback-note">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {kind && <span className="rounded-full border border-primary/60 px-3 py-0.5 font-semibold">{kind}</span>}
        <span className="text-muted-foreground">{when(n.created_at)}</span>
      </div>
      {n.body && <p className="mt-2 whitespace-pre-wrap break-words">{n.body}</p>}
      {n.email && (
        <p className="mt-2 text-sm">
          Reply to: <a className="underline" href={`mailto:${n.email}`}>{n.email}</a>
        </p>
      )}
      <p className="mt-2 break-words text-sm text-muted-foreground">{where}</p>
      <p className="text-sm text-muted-foreground">{device}</p>
      <div className="mt-3 flex gap-2">
        <form action={markFeedback}>
          <input type="hidden" name="id" value={n.id} />
          <input type="hidden" name="status" value={n.status === "new" ? "done" : "new"} />
          <button type="submit" className="min-h-11 rounded-full border border-border px-4 text-sm font-semibold">
            {n.status === "new" ? "Mark read" : "Mark new"}
          </button>
        </form>
        <form action={removeFeedback}>
          <input type="hidden" name="id" value={n.id} />
          <button type="submit" className="min-h-11 rounded-full border border-border px-4 text-sm text-muted-foreground">Delete</button>
        </form>
      </div>
    </li>
  )
}
