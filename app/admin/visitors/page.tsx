import Link from "next/link"
import { notFound } from "next/navigation"

import { BackLink } from "@/components/BackLink"
import { optionalUserId } from "@/src/db/auth"
import { readDailyVisitsSince, readVisitsBytes, readVisitsSince, VISITS_MAX_BYTES_STORED } from "@/src/db/siteVisitsRepo"
import { ROUTES } from "@/src/shared/routes"
import { isFullAccount } from "@/src/shared/siteScope"
import { buildReport, fmtMs, type Count, type ScreenRow } from "@/src/visits/report"

/**
 * THE VISITOR DASHBOARD (his ask, 2026-12-22): who came, from which post, how far each visitor walked through the
 * quit tool, how long each screen took, where they stopped. Only the accounts in `FULL_SITE_ACCOUNTS` (his) can open
 * it; anyone else gets "not found" (the proxy refuses them first, this is the second lock).
 * Numbers: src/visits/report.ts. What is stored: supabase/migrations/20261222160000_site_visits.sql.
 */

export const metadata = { title: "Visitors", robots: { index: false, follow: false } }

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
] as const

type Search = Promise<{ [key: string]: string | string[] | undefined }>

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined)

function startOf(days: number): Date {
  // "Today" starts at midnight in Copenhagen; 7 and 30 days count back from now.
  const now = new Date()
  if (days !== 1) return new Date(now.getTime() - days * 86_400_000)
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Copenhagen", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now)
  const [h = "0", m = "0"] = parts.split(":")
  return new Date(now.getTime() - (Number(h) * 60 + Number(m)) * 60_000 - now.getSeconds() * 1000)
}

export default async function VisitorsPage({ searchParams }: { searchParams: Search }) {
  if (!isFullAccount(await optionalUserId(), process.env.FULL_SITE_ACCOUNTS)) notFound()

  const sp = await searchParams
  const days = RANGES.find((r) => String(r.days) === one(sp.days))?.days ?? 7
  const habit = one(sp.habit)
  const tag = one(sp.tag)
  const link = (change: Record<string, string | undefined>) => {
    const q = new URLSearchParams()
    const next = { days: String(days), habit, tag, ...change }
    for (const [k, v] of Object.entries(next)) if (v) q.set(k, v)
    return `${ROUTES.visitors}?${q.toString()}`
  }

  const all = await readVisitsSince(startOf(days).toISOString())
  const rows = all.filter((r) => (!habit || r.addiction === habit) && (!tag || r.src === tag))
  const r = buildReport(rows)
  const older = await readDailyVisitsSince(new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10))
  const olderVisits = older.reduce((s, x) => s + x.visits, 0)
  const bytes = await readVisitsBytes()
  const fullPct = Math.round((bytes / VISITS_MAX_BYTES_STORED) * 100)

  const first = r.start[0]?.reached ?? 0
  const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0)
  const saved = r.ladder.find((x) => x.name === "Saved answers")?.n ?? 0
  const accounts = r.ladder.find((x) => x.name === "Made an account")?.n ?? 0

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-4 text-foreground">
      <BackLink fallback={ROUTES.dashboard} fallbackLabel="Home" className="mb-2 inline-flex items-center gap-2 text-sm text-muted-foreground" />
      <h1 className="text-3xl font-bold">Visitors</h1>
      <nav className="mt-3 flex flex-wrap gap-2" aria-label="Time range">
        {RANGES.map((x) => (
          <Link
            key={x.days}
            href={link({ days: String(x.days) })}
            className={`rounded-full border px-4 py-2 text-sm font-semibold ${x.days === days ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
          >
            {x.label}
          </Link>
        ))}
        {habit && <Link href={link({ habit: undefined })} className="rounded-full border border-primary px-4 py-2 text-sm">Habit: {habit} ✕</Link>}
        {tag && <Link href={link({ tag: undefined })} className="rounded-full border border-primary px-4 py-2 text-sm">Post: {tag} ✕</Link>}
      </nav>

      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi n={r.quitVisits} label="visits to the quit tool" />
        <Kpi n={r.siteVisits} label="visits to the rest of the site" />
        <Kpi n={saved} label="saved their answers" />
        <Kpi n={accounts} label="made an account" />
      </section>
      <p className="mt-2 text-sm text-muted-foreground">Not counted: you, our own tests, robots, and browsers that ask not to be tracked.</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card title="Visits per day">
          {r.byDay.length === 0 && <Empty />}
          {r.byDay.map((d) => (
            <Bar key={d.day} label={d.day.slice(5)} n={d.quit + d.site} of={Math.max(...r.byDay.map((x) => x.quit + x.site))} note={`${d.quit} quit · ${d.site} site`} />
          ))}
        </Card>

        <Card title="Where they came from">
          {r.sources.length === 0 && <Empty />}
          {r.sources.map((s) => <Bar key={s.name} label={s.name} n={s.n} of={r.sources[0]?.n ?? 1} />)}
          <p className="mt-3 text-sm text-muted-foreground">
            Apps often hide which post a visitor came from. A link with <code>?src=name</code> at the end (for example
            10kdaysclub.com/quit?src=snowglobe) shows up below, per post.
          </p>
          {r.tags.length > 0 && (
            <table className="mt-2 w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr><th className="py-1 font-normal">Post</th><th className="font-normal">Visits</th><th className="font-normal">Saved</th><th className="font-normal">Account</th><th className="font-normal">Coach</th></tr>
              </thead>
              <tbody>
                {r.tags.map((t) => (
                  <tr key={t.tag} className="border-t border-border">
                    <td className="py-1"><Link className="underline" href={link({ tag: t.tag })}>{t.tag}</Link></td>
                    <td>{t.visits}</td><td>{t.saved}</td><td>{t.accounts}</td><td>{t.coach}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Who">
          <Chips title="Habit picked" items={r.addictions} href={(name) => link({ habit: name })} />
          <Chips title="Device" items={r.devices} />
          <Chips title="Country" items={r.countries} />
        </Card>

        <Card title="How far they walked">
          <p className="mb-2 text-sm text-muted-foreground">Time = the middle visitor&apos;s time on the screen.</p>
          {r.start.map((s, i) => (
            <Bar
              key={s.place}
              label={s.name}
              n={s.reached}
              of={first}
              note={`${s.reached}${i > 0 ? ` · ${lost(r.start[i - 1]!.reached, s.reached)}` : ""}${s.medianMs !== null ? ` · ${fmtMs(s.medianMs)}` : ""}`}
            />
          ))}
          {r.ladder.map((s) => <Bar key={s.name} label={s.name} n={s.n} of={first} note={`${s.n} · ${pct(s.n, first)}%`} />)}
        </Card>
      </div>

      <Card title="Where they get stuck" className="mt-4">
        {r.stuck.length === 0 && <p className="text-sm text-muted-foreground">Shows once a screen has been seen by 5 visits.</p>}
        <ol className="space-y-3">
          {r.stuck.map((s) => (
            <li key={s.tool + s.place}>
              <b>{s.name}</b>
              <span className="text-sm text-muted-foreground">{s.tool ? ` · ${r.tools.find((t) => t.tool === s.tool)?.name ?? s.tool}` : ""}</span>
              <div className="text-sm">
                {s.left} of {s.reached} left here ({pct(s.left, s.reached)}%)
                {s.medianMs !== null && ` · ${fmtMs(s.medianMs)} on it`}
                {s.back > 0 && ` · ${s.back} went back`}
                {s.grey > 0 && ` · ${s.grey} tapped a grey Next`}
                {s.tall > 0 && ` · ${s.tall} had to scroll`}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <h2 className="mt-8 text-2xl font-bold">Every tool, screen by screen</h2>
      <p className="text-sm text-muted-foreground">Tap a tool. Left = the visit ended on that screen. Back, grey Next and scroll count visits.</p>
      <div className="mt-2 space-y-2">
        {r.tools.length === 0 && <Empty />}
        {r.tools.map((t) => (
          <details key={t.tool} className="rounded-xl border border-border bg-card p-3">
            <summary className="cursor-pointer font-semibold">
              {t.name} <span className="font-normal text-muted-foreground">· opened {t.opened} · finished {t.finished}</span>
            </summary>
            <Screens rows={t.screens} />
          </details>
        ))}
      </div>

      <h2 className="mt-8 text-2xl font-bold">Visits, one by one</h2>
      <p className="text-sm text-muted-foreground">The latest 60. Times are rounded to the hour. Never names, answers or anything typed.</p>
      <div className="mt-2 divide-y divide-border rounded-xl border border-border bg-card px-3">
        {r.visits.length === 0 && <div className="py-3"><Empty /></div>}
        {r.visits.map((v) => (
          <div key={v.id} className="py-3">
            <div className="text-sm"><b>{v.hour}</b> <span className="text-muted-foreground">· {[v.device, v.from, v.country, v.addiction].filter(Boolean).join(" · ")}</span></div>
            <div className="mt-1 flex flex-wrap gap-1">
              {v.path.map((p, i) => (
                <span
                  key={i}
                  className={`rounded-md border px-2 py-0.5 text-xs ${p.kind === "end" ? "border-primary font-semibold text-primary" : p.kind === "action" ? "border-primary" : "border-border"}`}
                >
                  {p.text}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card title="Things done">
          {r.actions.length === 0 && <Empty />}
          {r.actions.map((a) => <Bar key={a.name} label={a.name} n={a.n} of={r.actions[0]?.n ?? 1} />)}
        </Card>
        <Card title="Rest of the site: pages opened">
          {r.pages.length === 0 && <Empty />}
          {r.pages.map((a) => <Bar key={a.name} label={a.name} n={a.n} of={r.pages[0]?.n ?? 1} />)}
        </Card>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        Each visit is kept step by step for 30 days, then only as daily totals. Daily totals of the last year: {olderVisits} visits.
        Room for visits: {fullPct}% used of 30 MB.
      </p>
      {fullPct >= 80 && (
        <p className="mt-2 rounded-lg border border-primary p-3 text-sm" role="alert">
          The visit store is {fullPct}% full. At 100% new visits are not counted until the nightly clean-up makes room.
          A bigger database plan would lift this (Supabase Pro, $25 a month; your call).
        </p>
      )}
    </main>
  )
}

function lost(before: number, now: number): string {
  if (!before || now >= before) return "0% lost"
  return `−${Math.round(((before - now) / before) * 100)}%`
}

function Kpi({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <b className="block text-2xl">{n.toLocaleString("en-US")}</b>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  )
}

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-border bg-card p-4 ${className}`}>
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

function Empty() {
  return <p className="text-sm text-muted-foreground">Nothing yet in this range.</p>
}

function Bar({ label, n, of, note }: { label: string; n: number; of: number; note?: string }) {
  const w = of ? Math.max(1, Math.round((n / of) * 100)) : 0
  return (
    <div className="py-1">
      <div className="flex justify-between gap-2 text-sm">
        <span className="min-w-0 break-words">{label}</span>
        <span className="shrink-0 text-muted-foreground">{note ?? n}</span>
      </div>
      <div className="mt-1 h-2 rounded bg-muted">
        <div className="h-2 rounded bg-primary" style={{ width: `${w}%` }} />
      </div>
    </div>
  )
}

function Chips({ title, items, href }: { title: string; items: Count[]; href?: (name: string) => string }) {
  const total = items.reduce((s, x) => s + x.n, 0)
  if (!items.length) return null
  return (
    <div className="mb-3">
      <div className="text-sm text-muted-foreground">{title}</div>
      <div className="mt-1 flex flex-wrap gap-1">
        {items.map((x) => {
          const text = `${x.name} ${Math.round((x.n / total) * 100)}%`
          return href ? (
            <Link key={x.name} href={href(x.name)} className="rounded-full border border-border px-2 py-0.5 text-sm underline">{text}</Link>
          ) : (
            <span key={x.name} className="rounded-full border border-border px-2 py-0.5 text-sm">{text}</span>
          )
        })}
      </div>
    </div>
  )
}

function Screens({ rows }: { rows: ScreenRow[] }) {
  const top = Math.max(1, ...rows.map((x) => x.reached))
  return (
    <div className="mt-2">
      {rows.map((s) => (
        <div key={s.place} className="border-t border-border py-2 first:border-t-0">
          <Bar label={s.name} n={s.reached} of={top} note={`${s.reached} reached${s.medianMs !== null ? ` · ${fmtMs(s.medianMs)}` : ""}`} />
          {(s.left > 0 || s.back > 0 || s.grey > 0 || s.tall > 0) && (
            <div className="mt-1 text-xs text-muted-foreground">
              {[
                s.left > 0 && `${s.left} left here`,
                s.back > 0 && `${s.back} went back`,
                s.grey > 0 && `${s.grey} tapped a grey Next`,
                s.tall > 0 && `${s.tall} had to scroll`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
