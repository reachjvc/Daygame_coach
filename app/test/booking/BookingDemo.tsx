"use client"

import { useMemo, useRef, useState } from "react"

import { bankOf, inTime, type Bank, type BankInput, type Call } from "@/src/coaching/calls/bank"
import { copenhagenDay } from "@/src/coaching/calls/clock"
import { BREAK_MINUTES, DAY_MS, MINUTE_MS } from "@/src/coaching/calls/rules"
import { freeSlots, type Hours } from "@/src/coaching/calls/slots"
import type { CallActions, CallsView } from "@/src/coaching/calls/view"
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
  const calls = useRef<Call[]>(
    scene === "week2" ? [{ id: "one", kind: "first", starts_at: new Date(now.getTime() - 6 * DAY_MS).toISOString(), ends_at: new Date(now.getTime() - 6 * DAY_MS + 50 * MINUTE_MS).toISOString(), status: "booked" }] : [],
  )
  const count = useRef(0)
  const bank = (): Bank => {
    const input: BankInput = { applicationStatus: scene === "free" ? "new" : "accepted", paidAt: scene === "free" ? null : now.toISOString(), extraCalls: 0, callsUntil: null, calls: calls.current, days: 30 }
    return bankOf(input, now)
  }
  const view = (): CallsView => {
    const b = bank()
    const slots = b.next ? freeSlots({ now, minutes: b.next.minutes, notBefore: b.next.notBefore, notAfter: b.next.notAfter, hours, busy: [] }) : []
    const on = b.upcoming
    return {
      mode: scene === "free" ? "free" : "bank",
      upcoming: on && { id: on.id, kind: on.kind, startsAt: on.starts_at, minutes: (Date.parse(on.ends_at) - Date.parse(on.starts_at)) / MINUTE_MS, link: LINK, inTime: inTime(on, now), slots },
      next: !on && b.next ? { minutes: b.next.minutes, slots } : null,
      seats: b.seats,
      left: b.left,
      endsAt: b.endsAt?.toISOString() ?? null,
    }
  }
  const actions: CallActions = {
    book: async (startsAt, _zone, moves) => {
      const next = bank().next!
      calls.current = calls.current.map((c) => (c.id === moves ? { ...c, status: "moved" as const } : c))
      calls.current.push({ id: `demo-${++count.current}`, kind: next.kind, starts_at: startsAt, ends_at: new Date(Date.parse(startsAt) + next.minutes * MINUTE_MS).toISOString(), status: "booked" })
      return { ok: true, view: view() }
    },
    cancel: async (id) => {
      calls.current = calls.current.map((c) => (c.id === id ? { ...c, status: "cancelled" as const } : c))
      return { ok: true, view: view() }
    },
  }
  const [start] = useState<CallsView>(() => {
    const b = bankOf({ applicationStatus: scene === "free" ? "new" : "accepted", paidAt: scene === "free" ? null : now.toISOString(), extraCalls: 0, callsUntil: null, days: 30, calls: scene === "week2" ? [{ id: "one", kind: "first", starts_at: new Date(now.getTime() - 6 * DAY_MS).toISOString(), ends_at: new Date(now.getTime() - 6 * DAY_MS + (50 + BREAK_MINUTES) * MINUTE_MS).toISOString(), status: "booked" }] : [] }, now)
    return { mode: scene === "free" ? "free" : "bank", upcoming: null, next: { minutes: b.next!.minutes, slots: freeSlots({ now, minutes: b.next!.minutes, notBefore: b.next!.notBefore, notAfter: b.next!.notAfter, hours, busy: [] }) }, seats: b.seats, left: b.left, endsAt: b.endsAt?.toISOString() ?? null }
  })
  return <CallScreen start={start} actions={actions} calendarHref="#" />
}
