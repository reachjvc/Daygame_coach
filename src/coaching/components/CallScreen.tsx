"use client"

import { CalendarPlus, Check, Video } from "lucide-react"
import { useState, useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { LATE_HOURS } from "@/src/coaching/calls/rules"
import type { CallActions, CallAnswer, CallProblem, CallsView, SeatView } from "@/src/coaching/calls/view"

import { CallPicker, sayTime } from "./CallPicker"
import css from "./calls.module.css"

/**
 * HIS CALLS, on one phone screen: pick a time, or see the one that is booked (join, move, cancel). The server decides
 * everything (`actions`); this only draws what it answers. Used by /coaching/call and, with pretend answers, by
 * /test/booking.
 */
const PROBLEMS: Record<CallProblem, string> = {
  taken: "That time was just taken. Pick another one.",
  already: "Something changed since you opened this page. This is how it stands now.",
  late: `It is less than ${LATE_HOURS} hours before the call, so it cannot move any more.`,
  tooMany: "That was a lot of changes. Try again in an hour.",
  failed: "That did not go through. Check your connection and try again.",
}

const nothing = () => () => {}
/** False on the server and for the first draw: times need the visitor's own clock. */
const useInBrowser = () => useSyncExternalStore(nothing, () => true, () => false)

export function CallScreen({ start, actions, calendarHref }: { start: CallsView; actions: CallActions; calendarHref: string }) {
  const inBrowser = useInBrowser()
  const [view, setView] = useState(start)
  const [picked, setPicked] = useState<number | null>(null)
  const [step, setStep] = useState<"see" | "move" | "cancel">("see")
  const [busy, setBusy] = useState(false)
  const [fresh, setFresh] = useState(false)
  const [problem, setProblem] = useState<CallProblem | null>(null)

  const usable = view.seats.filter((s) => s.state === "booked" || s.state === "open")
  const seat = usable.find((s) => s.seat === picked) ?? firstSeat(usable)

  function look(at: number) {
    setPicked(at)
    setStep("see")
    setFresh(false)
    setProblem(null)
  }

  async function run(at: number, ask: () => Promise<CallAnswer>, booked: boolean) {
    setBusy(true)
    setProblem(null)
    // The screen stays on this call, whatever the others are.
    setPicked(at)
    try {
      const answer = await ask()
      if (answer.view) setView(answer.view)
      if (answer.ok) {
        setFresh(booked)
        setStep("see")
      } else {
        setProblem(answer.problem)
        if (answer.problem !== "taken" && answer.view) setStep("see")
      }
    } catch {
      setProblem("failed")
    }
    setBusy(false)
  }

  const zone = inBrowser ? Intl.DateTimeFormat().resolvedOptions().timeZone : ""
  const alert = problem && (
    <p role="alert" className="text-sm text-destructive">
      {PROBLEMS[problem]}
    </p>
  )

  if (!inBrowser) return <div className="h-72 animate-pulse rounded-2xl bg-card/60" data-testid="call-loading" />

  if (view.mode === "closed") return <Plain title="Booking is not open yet" text="I will email you to find a time." />
  if (view.mode === "none") return <Plain title="Nothing to book right now" text="Did we just talk? Then look in your email for the next step." />

  const seats = view.mode === "bank" && <Seats seats={view.seats} on={seat?.seat ?? null} busy={busy} onLook={look} />

  if (!seat) {
    return (
      <div className="flex flex-col gap-4">
        {seats}
        {alert}
        <Plain title="That was your last call" text="Proud of you for doing this. Write to me any time." />
      </div>
    )
  }

  const on = seat.call
  if (on && step !== "move") {
    const next = view.seats.find((s) => s.state === "open")
    return (
      <div className="flex flex-col gap-4 [@media(max-height:620px)]:gap-2.5" data-testid="call-booked">
        {seats}
        <Ticket key={on.id} startsAt={on.startsAt} minutes={seat.minutes} fresh={fresh} />
        {alert}
        {step === "cancel" ? (
          <div className={cn(css.rise, "flex flex-col gap-3 rounded-xl border border-border bg-card p-4")}>
            <p>{on.inTime ? "Cancel this call? You can pick a new time right after." : `Cancel this call? It is less than ${LATE_HOURS} hours before, so it counts as used.`}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" disabled={busy} onClick={() => setStep("see")}>
                Keep it
              </Button>
              <Button variant="destructive" disabled={busy} onClick={() => run(seat.seat, () => actions.cancel(on.id), false)} data-testid="call-cancel-yes">
                {busy ? "One moment..." : "Cancel it"}
              </Button>
            </div>
          </div>
        ) : (
          <div className={cn(fresh && css.after, "flex flex-col gap-2")}>
            {fresh && <p className="text-center text-sm text-muted-foreground">Talk soon. The link is in your email too.</p>}
            <div className="grid grid-cols-2 gap-2">
              <Button asChild className="min-h-12">
                <a href={view.link} target="_blank" rel="noopener noreferrer">
                  <Video aria-hidden /> Join the call
                </a>
              </Button>
              <Button asChild variant="outline" className="min-h-12">
                <a href={`${calendarHref}?id=${on.id}`} download="call.ics">
                  <CalendarPlus aria-hidden /> To calendar
                </a>
              </Button>
            </div>
            {next && (
              <Button variant="outline" className="min-h-12 [@media(max-height:620px)]:min-h-11" onClick={() => look(next.seat)} data-testid="call-book-next">
                {`Book ${nameOf(next)} too`}
              </Button>
            )}
            <div className="flex justify-center gap-6 text-sm text-muted-foreground">
              {on.inTime && (
                <button
                  type="button"
                  className="min-h-11 underline underline-offset-4"
                  onClick={() => {
                    setProblem(null)
                    setStep("move")
                  }}
                  data-testid="call-move"
                >
                  Move it
                </button>
              )}
              <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => setStep("cancel")} data-testid="call-cancel">
                Cancel it
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  const kick = view.mode === "free" ? `Free ${seat.minutes}-minute video call` : `${seat.minutes}-minute video call${view.left > 0 && !on ? ` · ${view.left} left to book` : ""}`
  const title = on ? "Pick a new time" : view.mode === "free" ? "When can you talk?" : `Book ${nameOf(seat)}`
  const othersBooked = seat.week === 1 && view.seats.some((s) => s.week !== 1 && s.state === "booked")
  const empty = othersBooked ? "No free times before your next call. Move that one first." : "No free times in these two weeks. Look again in a day or two."

  return (
    <div className={cn(css.slideIn, "flex flex-col gap-3 [@media(max-height:620px)]:gap-2")} key={`${seat.seat}-${step}`} data-testid="call-picker">
      {seats}
      <div>
        <p className="text-sm font-semibold text-primary">{kick}</p>
        <h1 className="text-2xl font-bold leading-tight [@media(max-height:620px)]:text-xl">{title}</h1>
        <p className="text-sm text-muted-foreground">Your time zone: {zone.split("/").pop()!.replaceAll("_", " ")}</p>
      </div>
      {alert}
      <CallPicker
        slots={seat.slots}
        verb={on ? "Move to" : "Book"}
        empty={empty}
        busy={busy}
        onPick={(startsAt) => run(seat.seat, () => actions.book({ seat: seat.seat, startsAt, timeZone: zone, moves: on?.id ?? null }), true)}
      />
      {on && (
        <button type="button" className="min-h-11 self-center text-sm text-muted-foreground underline underline-offset-4 [@media(max-height:620px)]:min-h-9" onClick={() => setStep("see")}>
          Keep the time I have
        </button>
      )}
    </div>
  )
}

/** What he sees first: the call that is on soonest, else the first one to book. */
function firstSeat(usable: SeatView[]): SeatView | undefined {
  const booked = usable.filter((s) => s.call).sort((a, b) => Date.parse(a.call!.startsAt) - Date.parse(b.call!.startsAt))
  return booked[0] ?? usable[0]
}

const nameOf = (s: SeatView) => (s.week === 1 ? "your first call" : s.week ? `your week ${s.week} call` : "an extra call")

function Plain({ title, text }: { title: string; text: string }) {
  return (
    <div className={css.rise} data-testid="call-nothing">
      <h1 className="text-2xl font-bold leading-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
    </div>
  )
}

/** The booked call as a calendar leaf. Just booked: it drops in, a ring closes around it and the tick is drawn. */
function Ticket({ startsAt, minutes, fresh }: { startsAt: string; minutes: number; fresh: boolean }) {
  const at = new Date(startsAt)
  return (
    <div className="flex flex-col items-center gap-5 text-center [@media(max-height:620px)]:gap-3.5">
      <div className="relative">
        {fresh && <span aria-hidden className={cn(css.burst, "absolute inset-0 rounded-3xl border-4 border-primary")} />}
        <div className={cn(fresh && css.leaf, "w-36 overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-primary/20 [@media(max-height:620px)]:w-28")}>
          <p className="bg-primary py-1.5 text-sm font-bold uppercase tracking-wide text-primary-foreground [@media(max-height:620px)]:py-1">{at.toLocaleDateString("en-GB", { month: "long" })}</p>
          <p className="pt-2 text-6xl font-extrabold leading-none tabular-nums [@media(max-height:620px)]:text-5xl">{at.getDate()}</p>
          <p className="pb-3 pt-1 text-sm text-muted-foreground [@media(max-height:620px)]:pb-2">{at.toLocaleDateString("en-GB", { weekday: "long" })}</p>
        </div>
        <svg viewBox="0 0 40 40" className="absolute -bottom-3 -right-3 size-11 rounded-full bg-background" aria-hidden>
          <circle cx="20" cy="20" r="17" fill="none" strokeWidth="3" pathLength={1} transform="rotate(-90 20 20)" className={cn("stroke-primary", fresh && css.ring)} />
          <path d="M12.5 20.5l5 5 10-11" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className={cn("stroke-primary", fresh && css.tick)} />
        </svg>
      </div>
      <div className={cn(fresh && css.after)}>
        <h1 className="text-3xl font-bold leading-tight [@media(max-height:620px)]:text-2xl" data-testid="call-when">
          {at.toLocaleDateString("en-GB", { weekday: "long" })} {sayTime(startsAt)}
        </h1>
        <p className="text-muted-foreground">{minutes} minutes, by video</p>
      </div>
    </div>
  )
}

/** His bank of calls, one tab each: a booked one shows its date, one without a time opens the days to pick from. */
function Seats({ seats, on, busy, onLook }: { seats: SeatView[]; on: number | null; busy: boolean; onLook: (seat: number) => void }) {
  return (
    <ol className="flex gap-1.5" aria-label="Your calls" data-testid="call-seats">
      {seats.map((s) => {
        const label = s.week ? `Week ${s.week}` : s.seat === 0 ? "Free" : "Extra"
        const under = s.call ? new Date(s.call.startsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : `${s.minutes} min`
        return (
          <li key={s.seat} className="min-w-0 flex-1">
            <button
              type="button"
              data-testid="call-seat"
              data-state={s.state}
              disabled={busy || s.state === "done" || s.state === "later"}
              aria-pressed={s.seat === on}
              aria-label={`${label}, ${s.state === "done" ? "done" : s.call ? `booked for ${under}` : s.state === "open" ? "not booked yet" : "not open yet"}`}
              onClick={() => onLook(s.seat)}
              className={cn(
                "flex h-11 w-full min-w-0 flex-col items-center justify-center rounded-lg border text-[11px] leading-tight transition-[background-color,border-color] duration-200 [@media(max-height:620px)]:h-10",
                s.state === "done" && "border-primary bg-primary text-primary-foreground",
                s.state === "booked" && "border-primary text-primary",
                s.state === "open" && "border-dashed border-primary",
                s.state === "later" && "border-border text-muted-foreground",
                s.seat === on && "bg-primary/20 ring-1 ring-primary",
              )}
            >
              {s.state === "done" ? (
                <Check className="size-4" aria-hidden />
              ) : (
                <>
                  <span className="font-semibold">{label}</span>
                  {seats.length <= 5 && <span className="whitespace-nowrap">{under}</span>}
                </>
              )}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
