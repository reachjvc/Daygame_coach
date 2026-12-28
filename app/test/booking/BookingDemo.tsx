"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { bankOf, FIRST_SEAT, FREE_SEAT, type Call } from "@/src/coaching/calls/bank"
import { copenhagenDay } from "@/src/coaching/calls/clock"
import { BREAK_MINUTES, DAY_MS, MINUTE_MS, MINUTES } from "@/src/coaching/calls/rules"
import { freeSlots, type Hours } from "@/src/coaching/calls/slots"
import { viewOf, type CallActions } from "@/src/coaching/calls/view"
import { applyChange, HoursGrid } from "@/src/coaching/components/HoursGrid"
import { CallScreen } from "@/src/coaching/components/CallScreen"

type Scene = "free" | "first" | "week2" | "hours"
const SCENES: { id: Scene; label: string }[] = [
  { id: "free", label: "Free call" },
  { id: "first", label: "Just paid" },
  { id: "week2", label: "Week 2" },
  { id: "hours", label: "Your hours" },
]
const LINK = "https://meet.google.com/"

/** The real rules (bank.ts, slots.ts) over a pretend man, kept in this tab only. */
export function BookingDemo({ now: nowIso }: { now: string }) {
  const now = useMemo(() => new Date(nowIso), [nowIso])
  const [scene, setScene] = useState<Scene>("free")
  const [hours, setHours] = useState<Hours>({ weekly: [], days: [] })
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-4 pb-3 text-foreground">
      <nav className="flex gap-1 py-1" aria-label="What to look at">
        {SCENES.map((s) => (
          <button key={s.id} type="button" aria-pressed={scene === s.id} onClick={() => setScene(s.id)} className={`min-h-11 flex-1 rounded-lg text-xs ${scene === s.id ? "bg-card font-semibold" : "text-muted-foreground"}`}>
            {s.label}
          </button>
        ))}
      </nav>
      <div className="pt-1 [@media(min-height:700px)]:pt-[6vh]">
        {scene === "hours" ? (
          <HoursGrid
            start={hours}
            today={copenhagenDay(now)}
            calls={[{ startsAt: freeSlots({ now, minutes: 50, notBefore: null, notAfter: null, hours: { weekly: [], days: [] }, busy: [] })[3]!, endsAt: "", name: "Sam" }].map((c) => ({ ...c, endsAt: new Date(Date.parse(c.startsAt) + 50 * MINUTE_MS).toISOString() }))}
            save={async (c) => {
              setHours((h) => applyChange(h, c))
              return true
            }}
          />
        ) : (
          <Man key={scene} scene={scene} now={now} hours={hours} />
        )}
      </div>
    </main>
  )
}

function Man({ scene, now, hours }: { scene: Exclude<Scene, "hours">; now: Date; hours: Hours }) {
  const list = useRef<Call[]>([])
  const count = useRef(0)
  const viewNow = (calls: Call[]) => {
    const paid = scene !== "free"
    const bank = bankOf({ applicationStatus: paid ? "accepted" : "new", paidAt: paid ? now.toISOString() : null, extraCalls: 0, callsUntil: null, calls, days: 30 }, now)
    const busy = calls.filter((c) => c.status === "booked").map((c) => ({ id: c.id, starts_at: c.starts_at, busy_until: new Date(Date.parse(c.ends_at) + BREAK_MINUTES * MINUTE_MS).toISOString() }))
    return viewOf(bank, paid, LINK, hours, busy, now)
  }
  const change = (calls: Call[]) => {
    list.current = calls
    return { ok: true as const, view: viewNow(calls) }
  }
  const [start] = useState(() => viewNow(startCalls(scene, now)))
  useEffect(() => {
    list.current = startCalls(scene, now)
  }, [scene, now])

  const actions: CallActions = {
    book: async ({ seat, startsAt, moves }) => {
      const kind = seat === FREE_SEAT ? "free" : seat === FIRST_SEAT ? "first" : "follow"
      const made: Call = { id: `demo-${++count.current}`, kind, seat, starts_at: startsAt, ends_at: new Date(Date.parse(startsAt) + MINUTES[kind] * MINUTE_MS).toISOString(), status: "booked" }
      return change([...list.current.map((c) => (c.id === moves ? { ...c, status: "moved" as const } : c)), made])
    },
    cancel: async (id) => change(list.current.map((c) => (c.id === id ? { ...c, status: "cancelled" as const } : c))),
  }
  return <CallScreen start={start} actions={actions} calendarHref="#" />
}

/** In week 2 the first call was six days ago. */
function startCalls(scene: Scene, now: Date): Call[] {
  if (scene !== "week2") return []
  const at = now.getTime() - 6 * DAY_MS
  return [{ id: "one", kind: "first", seat: FIRST_SEAT, starts_at: new Date(at).toISOString(), ends_at: new Date(at + MINUTES.first * MINUTE_MS).toISOString(), status: "booked" }]
}
