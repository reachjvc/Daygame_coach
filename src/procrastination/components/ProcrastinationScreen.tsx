"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PAGE_ACCOUNT_HEADER } from "@/src/shared/pageAccount"
import { ROUTES } from "@/src/shared/routes"
import { useAccountTimer } from "@/src/timetrack/hooks/useAccountTimer"
import { formatClock } from "@/src/timetrack/timetrackFormatService"
import { cleanReason, dayIn, newestFirst, REASON_MAX, tallyReasons, type ProcrastinationMark } from "../procrastinationService"

/** How many of the latest marks the list under the reasons shows */
const RECENT = 20
/** Waits before sending a mark again when no answer came back (it may have been saved: the same id saves once) */
const RETRY_AFTER_MS = [1_000, 3_000]

/** No answer from the server at all (no signal, the answer lost on the way) */
class NoAnswer extends Error {}

/** The server answered with a refusal; its sentence is written for a person */
class Refused extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

type Shown = ProcrastinationMark & { pending?: boolean }

/**
 * PROCRASTINATION EXPLORATION: TAP WHY YOU WANT TO STOP WORKING.
 *
 * The owner (2026-12-16). Write a reason once, then tap it each time it comes
 * back: every tap is one more mark. Each mark keeps the Time Log task that was
 * running (the server reads it when the mark is saved), and the top of the page
 * shows that task live. A mark can be undone from the list of recent marks.
 *
 * Nothing is kept only in this browser: a tap shows at once, and is taken back
 * with a message if the server did not save it.
 */
export function ProcrastinationScreen({ account }: { account: string }) {
  const [marks, setMarks] = useState<Shown[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [draft, setDraft] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, [])

  const call = useCallback(
    async (url: string, init?: RequestInit) => {
      let res: Response
      try {
        res = await fetch(url, {
          ...init,
          headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), [PAGE_ACCOUNT_HEADER]: account },
          cache: "no-store",
        })
      } catch {
        throw new NoAnswer("No connection")
      }
      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
      if (!res.ok) throw new Refused(typeof body.error === "string" ? body.error : "Something went wrong", res.status)
      return body
    },
    [account],
  )

  const load = useCallback(async () => {
    setLoadFailed(false)
    try {
      const body = await call("/api/procrastination")
      setMarks(body.marks as ProcrastinationMark[])
    } catch {
      setLoadFailed(true)
    }
  }, [call])

  useEffect(() => {
    void load()
  }, [load])

  // "Today" moves on at midnight even while the page stays open
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(tick)
  }, [])

  /** Save one mark. True when the server has it. */
  async function mark(rawReason: string): Promise<boolean> {
    const cleaned = cleanReason(rawReason)
    if ("error" in cleaned) {
      setMessage(cleaned.error)
      return false
    }
    const id = crypto.randomUUID()
    const optimistic: Shown = { id, reason: cleaned.reason, markedAt: new Date().toISOString(), task: null, pending: true }
    setMarks((all) => [...(all ?? []), optimistic])
    setMessage(null)
    const send = () => call("/api/procrastination", { method: "POST", body: JSON.stringify({ id, reason: cleaned.reason }) })
    try {
      let body: Record<string, unknown> | undefined
      for (let attempt = 0; body === undefined; attempt++) {
        try {
          body = await send()
        } catch (error) {
          if (!(error instanceof NoAnswer) || attempt >= RETRY_AFTER_MS.length) throw error
          await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER_MS[attempt]))
        }
      }
      const saved = body.mark as ProcrastinationMark
      setMarks((all) => (all ?? []).map((m) => (m.id === id ? saved : m)))
      return true
    } catch (error) {
      setMarks((all) => (all ?? []).filter((m) => m.id !== id))
      setMessage(`Not saved: ${error instanceof Error ? error.message : "try again"}`)
      return false
    }
  }

  async function submitNew(event: React.FormEvent) {
    event.preventDefault()
    const typed = draft
    setDraft("")
    if (!(await mark(typed))) setDraft(typed)
  }

  async function undo(target: Shown) {
    setMarks((all) => (all ?? []).filter((m) => m.id !== target.id))
    try {
      await call(`/api/procrastination/${target.id}`, { method: "DELETE" })
      setMessage(null)
    } catch (error) {
      // 404: the mark is gone already (undone on another device): what was asked for is true
      if (error instanceof Refused && error.status === 404) return
      setMarks((all) => [...(all ?? []), target])
      setMessage(`Not undone: ${error instanceof Error ? error.message : "try again"}`)
    }
  }


  const tallies = marks ? tallyReasons(marks, now, timeZone) : []
  const recent = marks ? newestFirst(marks).slice(0, RECENT) : []
  const todayTotal = tallies.reduce((sum, t) => sum + t.today, 0)

  return (
    <main className="mx-auto max-w-xl px-4 py-6 sm:py-10" data-testid="procrastination-page">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Procrastination exploration</h1>
      <p className="mt-1 text-sm text-muted-foreground">Each time you want to stop working, tap why. Every tap counts.</p>

      <CurrentTask />

      {loadFailed && (
        <div className="mt-6 rounded-xl border border-border bg-card p-4 text-sm" role="alert">
          <p className="text-foreground">Your marks could not be loaded.</p>
          <Button className="mt-3" variant="outline" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      )}

      {!loadFailed && marks === null && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}

      {marks !== null && (
        <>
          <form onSubmit={submitNew} className="mt-6 flex gap-2" data-testid="procrastination-new">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Why do you want to stop?"
              aria-label="Why do you want to stop?"
              maxLength={REASON_MAX}
              className="flex-1"
            />
            <Button type="submit" disabled={!draft.trim()}>
              Mark
            </Button>
          </form>

          {message && (
            <p className="mt-2 text-sm text-destructive" role="status">
              {message}
            </p>
          )}

          <section className="mt-6" aria-labelledby="procrastination-reasons">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 id="procrastination-reasons" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Your reasons
              </h2>
              {tallies.length > 0 && <span className="text-xs text-muted-foreground" data-testid="procrastination-today-total">{todayTotal} today</span>}
            </div>
            {tallies.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                No marks yet. Next time you want to stop, write why above and press Mark.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {tallies.map((t) => (
                  <li key={t.key}>
                    <button
                      type="button"
                      onClick={() => void mark(t.reason)}
                      className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/40 active:bg-muted/60"
                      data-testid="procrastination-reason"
                      aria-label={`${t.reason}: ${t.total} marks, ${t.today} today. Tap to add one.`}
                    >
                      <span className="min-w-0 flex-1 break-words text-sm text-foreground">{t.reason}</span>
                      <span className="shrink-0 text-right">
                        <span className="block text-lg font-semibold tabular-nums text-primary" data-testid="procrastination-count">
                          {t.total}
                        </span>
                        <span className="block text-xs text-muted-foreground">{t.today} today</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {recent.length > 0 && (
            <section className="mt-8" aria-labelledby="procrastination-recent">
              <h2 id="procrastination-recent" className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Latest marks
              </h2>
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {recent.map((m) => (
                  <li key={m.id} className={`flex items-center gap-3 px-4 py-2 ${m.pending ? "opacity-60" : ""}`} data-testid="procrastination-mark">
                    <span className="w-14 shrink-0 text-xs tabular-nums text-muted-foreground">{whenLabel(m.markedAt, now, timeZone)}</span>
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block break-words text-foreground">{m.reason}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {m.pending ? "Saving…" : m.task ? `During: ${taskLabel(m.task)}` : "No Time Log task running"}
                      </span>
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => void undo(m)}
                      disabled={m.pending}
                      aria-label={`Undo this mark: ${m.reason}`}
                      data-testid="procrastination-undo"
                    >
                      <X aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  )
}

/** The Time Log task running now, with its clock; the same answer the timer chip shows. */
function CurrentTask() {
  const { timer, serverOffset } = useAccountTimer(true)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!timer) return
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [timer])

  return (
    <div className="mt-4 rounded-xl border border-border bg-card px-4 py-3" data-testid="procrastination-task">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Working on now</p>
      {timer === undefined && <p className="mt-1 text-sm text-muted-foreground">Checking the Time Log…</p>}
      {timer === null && (
        <p className="mt-1 text-sm text-muted-foreground">
          No timer running.{" "}
          <Link href={ROUTES.time} className="text-primary underline-offset-4 hover:underline">
            Start one in the Time Log
          </Link>{" "}
          to see what you were on when you mark.
        </p>
      )}
      {timer && (
        <div className="mt-1 flex items-center gap-2">
          <span className="size-2 shrink-0 animate-pulse rounded-full bg-primary motion-reduce:animate-none" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-sm text-foreground">
            {timer.description.trim() || "(no description)"}
            {timer.projectName && <span className="text-muted-foreground"> · {timer.projectName}</span>}
          </span>
          <span className="shrink-0 text-sm tabular-nums text-primary">
            {formatClock(Math.max(0, Math.floor((now + serverOffset - Date.parse(timer.startedAt)) / 1000)))}
          </span>
        </div>
      )}
    </div>
  )
}

function taskLabel(task: NonNullable<ProcrastinationMark["task"]>): string {
  const name = task.description.trim() || "(no description)"
  return task.project ? `${name} · ${task.project}` : name
}

/** "14:03" today, "Mon 14:03" this past week, "3 Dec" before. */
function whenLabel(iso: string, now: Date, timeZone: string): string {
  const at = new Date(iso)
  const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).format(at)
  if (dayIn(iso, timeZone) === dayIn(now.toISOString(), timeZone)) return time
  if (now.getTime() - at.getTime() < 6 * 24 * 60 * 60_000) {
    return `${new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short" }).format(at)} ${time}`
  }
  return new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "short" }).format(at)
}
