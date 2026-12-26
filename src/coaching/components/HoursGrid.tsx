"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { addDaysToDateKey, copenhagenDay, isoWeekday } from "@/src/coaching/calls/clock"
import { COACH_ZONE, OPEN_HOURS } from "@/src/coaching/calls/rules"
import { blockedBy, hourKey, type Hours } from "@/src/coaching/calls/slots"
import { instantToWallClock } from "@/src/shared/dateUtils"

import css from "./calls.module.css"

/**
 * WHEN HE IS NOT AVAILABLE: tap an hour to block it, tap again to open it, tap a day's name for the whole day. "One week"
 * changes these dates; "Every week" changes the pattern. Each tap is saved at once. Copenhagen time, always.
 */
export type HoursChange = { every: boolean; day: string; hours: number[]; off: boolean }
export interface GridCall {
  startsAt: string
  endsAt: string
  name: string
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const MONTH = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })

/** The same change the server makes, on the screen's own copy. */
export function applyChange(hours: Hours, c: HoursChange): Hours {
  if (!c.every) {
    const changed = new Set(c.hours)
    return { ...hours, days: [...hours.days.filter((d) => d.day !== c.day || !changed.has(d.hour)), ...c.hours.map((hour) => ({ day: c.day, hour, off: c.off }))] }
  }
  const weekday = isoWeekday(c.day)
  const others = hours.weekly.filter((w) => w.weekday !== weekday || !c.hours.includes(w.hour))
  return {
    weekly: c.off ? [...others, ...c.hours.map((hour) => ({ weekday, hour }))] : others,
    days: hours.days.filter((d) => isoWeekday(d.day) !== weekday || !c.hours.includes(d.hour)),
  }
}

export function HoursGrid({ start, calls, today, save }: { start: Hours; calls: GridCall[]; today: string; save: (c: HoursChange) => Promise<boolean> }) {
  const [hours, setHours] = useState(start)
  const [every, setEvery] = useState(false)
  const [week, setWeek] = useState(0)
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null)

  // "One week" starts today, so nothing on it is already gone; the usual week runs Monday to Sunday.
  const first = addDaysToDateKey(today, every ? 1 - isoWeekday(today) : 7 * week)
  const days = WEEKDAYS.map((_, i) => addDaysToDateKey(first, i))
  const nameOf = (day: string) => WEEKDAYS[isoWeekday(day) - 1]!
  const blocked = blockedBy(every ? { weekly: hours.weekly, days: [] } : hours)
  const callAt = new Map<string, string>()
  for (const c of calls) {
    const day = copenhagenDay(new Date(c.startsAt))
    const from = Number(instantToWallClock(c.startsAt, COACH_ZONE).slice(11, 13))
    const to = Number(instantToWallClock(new Date(Date.parse(c.endsAt) - 60_000).toISOString(), COACH_ZONE).slice(11, 13))
    for (let h = from; h <= to; h++) callAt.set(hourKey(day, h), c.name)
  }

  async function change(day: string, list: number[], off: boolean) {
    const c: HoursChange = { every, day, hours: list, off }
    const before = hours
    setHours((h) => applyChange(h, c))
    const withCall = off && (every ? calls.some((x) => isoWeekday(copenhagenDay(new Date(x.startsAt))) === isoWeekday(day) && list.some((h) => callAt.has(hourKey(copenhagenDay(new Date(x.startsAt)), h)))) : list.some((h) => callAt.has(hourKey(day, h))))
    setNote(withCall ? { text: "You have a call booked then. It stays on. Cancel it under Coaching if you can't make it.", bad: false } : null)
    const saved = await save(c).catch(() => false)
    if (!saved) {
      setHours(before)
      setNote({ text: "That was not saved. Check your connection and tap again.", bad: true })
    }
  }

  return (
    <div className="flex flex-col gap-2" data-testid="hours-grid">
      <Tabs value={every ? "every" : "one"} onValueChange={(v) => setEvery(v === "every")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="one">One week</TabsTrigger>
          <TabsTrigger value="every">Every week</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex h-11 items-center justify-between">
        {every ? (
          <p className="w-full text-center text-sm">Your usual week</p>
        ) : (
          <>
            <Button variant="ghost" size="icon" aria-label="Week before" disabled={week === 0} onClick={() => setWeek(week - 1)}>
              <ChevronLeft />
            </Button>
            <p className="font-semibold" data-testid="hours-week">
              {MONTH(days[0]!)} – {MONTH(days[6]!)}
            </p>
            <Button variant="ghost" size="icon" aria-label="Week after" disabled={week === 52} onClick={() => setWeek(week + 1)}>
              <ChevronRight />
            </Button>
          </>
        )}
      </div>

      <div className="grid grid-cols-[2rem_repeat(7,minmax(0,1fr))] gap-1">
        <span />
        {days.map((day) => {
          const allOff = OPEN_HOURS.every((h) => blocked(day, h))
          return (
            <button
              key={day}
              type="button"
              onClick={() => change(day, [...OPEN_HOURS], !allOff)}
              aria-label={`${nameOf(day)}${every ? "" : ` ${MONTH(day)}`}: ${allOff ? "open the whole day" : "block the whole day"}`}
              data-testid="hours-day"
              className={cn("flex h-10 flex-col items-center justify-center rounded-lg text-xs leading-tight underline-offset-2 hover:underline [@media(max-height:680px)]:h-8", !every && day === today && "text-primary")}
            >
              <span className="font-semibold">{nameOf(day)}</span>
              {!every && <span>{Number(day.slice(8))}</span>}
            </button>
          )
        })}
        {OPEN_HOURS.map((hour) => (
          <div key={hour} className="contents">
            <span className="flex items-center justify-end pr-1 text-xs tabular-nums text-muted-foreground">{hour}</span>
            {days.map((day) => {
              const off = blocked(day, hour)
              const call = every ? undefined : callAt.get(hourKey(day, hour))
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={off}
                  aria-label={`${nameOf(day)}${every ? "" : ` ${MONTH(day)}`} ${hour}:00, ${off ? "blocked" : "open"}${call ? `, call with ${call}` : ""}`}
                  data-testid="hours-cell"
                  onClick={() => change(day, [hour], !off)}
                  className={cn(
                    "h-10 min-w-0 truncate rounded-md border px-0.5 text-[11px] font-semibold transition-[background-color,border-color] duration-150 [@media(max-height:680px)]:h-8",
                    off ? cn(css.blocked, "border-dashed border-border") : "border-primary/40 bg-primary/15",
                    call && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {call}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <p role={note?.bad ? "alert" : "status"} className={cn("min-h-10 text-sm [@media(max-height:680px)]:min-h-0", note?.bad ? "text-destructive" : "text-muted-foreground")}>
        {note?.text ?? "Orange is open. Tap to block or open it. Copenhagen time."}
      </p>
    </div>
  )
}
