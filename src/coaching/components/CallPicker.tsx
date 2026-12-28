"use client"

import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { DAYS_SHOWN } from "@/src/coaching/calls/rules"

import css from "./calls.module.css"

/**
 * PICK A DAY, THEN A TIME. Two weeks as two rows of days; a tapped day unfolds its times; a tapped time brings up the one
 * button. Everything is in the visitor's own time zone. Drawn in the browser only (CallScreen waits for it).
 */
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

/** The days to show, from the first with a free time, each with its times. */
export function daysOf(slots: readonly string[]): { date: Date; times: string[] }[] {
  if (slots.length === 0) return []
  const byDay = new Map<string, string[]>()
  for (const s of slots) {
    const key = dayKey(new Date(s))
    byDay.set(key, [...(byDay.get(key) ?? []), s])
  }
  const first = new Date(slots[0]!)
  const last = dayKey(new Date(slots.at(-1)!))
  const out: { date: Date; times: string[] }[] = []
  for (let i = 0; i < DAYS_SHOWN; i++) {
    const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i)
    out.push({ date, times: byDay.get(dayKey(date)) ?? [] })
    if (dayKey(date) === last) break
  }
  return out
}

export const sayTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
const sayDay = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")

export function CallPicker({ slots, verb, empty, busy, onPick }: { slots: readonly string[]; verb: string; /** Said when there is no time at all. */ empty: string; busy: boolean; onPick: (startsAt: string) => void }) {
  const days = useMemo(() => daysOf(slots), [slots])
  const [day, setDay] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const open = days.find((d) => dayKey(d.date) === day)
  // A time that went while he looked is not picked any more.
  const picked = open?.times.includes(time ?? "") ? time : null

  if (days.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-card p-4" data-testid="call-no-slots">
        {empty}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3 [@media(max-height:620px)]:gap-2">
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Days">
        {days.map(({ date, times }, i) => {
          const key = dayKey(date)
          const on = key === day
          return (
            <button
              key={key}
              type="button"
              disabled={times.length === 0 || busy}
              aria-pressed={on}
              aria-label={`${sayDay(date)}, ${times.length === 0 ? "nothing free" : `${times.length} free`}`}
              data-testid="call-day"
              onClick={() => {
                setDay(key)
                setTime(null)
              }}
              style={{ "--i": i } as React.CSSProperties}
              className={cn(
                css.rise,
                "flex h-[56px] min-w-0 flex-col items-center justify-center rounded-xl border text-[18px] font-bold leading-none transition-[background-color,border-color,color,box-shadow] duration-200 [@media(max-height:620px)]:h-11 [@media(max-height:620px)]:text-base",
                on ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/30" : "border-border bg-card hover:border-primary",
                times.length === 0 && "border-transparent bg-transparent font-normal text-muted-foreground opacity-50 hover:border-transparent",
              )}
            >
              <span className="mb-1 text-[11px] font-medium leading-none opacity-80 [@media(max-height:620px)]:mb-0.5">{date.toLocaleDateString("en-GB", { weekday: "short" })}</span>
              {date.getDate()}
            </button>
          )
        })}
      </div>

      {open ? (
        <div key={day} className={cn(css.unfold, "grid grid-cols-4 gap-1.5 sm:grid-cols-6")} role="group" aria-label={`Times on ${sayDay(open.date)}`}>
          {open.times.map((t, i) => (
            <button
              key={t}
              type="button"
              disabled={busy}
              aria-pressed={t === picked}
              data-testid="call-time"
              onClick={() => setTime(t)}
              style={{ "--i": i } as React.CSSProperties}
              className={cn(
                css.rise,
                css.time,
                "h-11 rounded-lg border font-semibold tabular-nums transition-[background-color,border-color,color] duration-200 [@media(max-height:620px)]:h-9",
                t === picked ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary",
              )}
            >
              {sayTime(t)}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Tap a day to see its times.</p>
      )}

      {picked && open && (
        <Button className={cn(css.rise, "min-h-12 w-full text-base sm:text-base [@media(max-height:620px)]:min-h-11")} disabled={busy} onClick={() => onPick(picked)} data-testid="call-confirm">
          {busy ? "One moment..." : `${verb} ${sayDay(open.date)}, ${sayTime(picked)}`}
        </Button>
      )}
    </div>
  )
}
