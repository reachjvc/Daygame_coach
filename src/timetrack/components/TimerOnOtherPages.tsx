"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { ROUTES } from "@/src/shared/routes"
import { useAccountTimer } from "../hooks/useAccountTimer"
import { formatClock } from "../timetrackFormatService"

/**
 * THE RUNNING TIMER, ON EVERY PAGE OF THE APP BUT THE TIME LOG.
 *
 * The owner (2026-12-06): "i also want to see the time running on the browser
 * page, if i am on another page". A small chip with the activity and a clock
 * counting from the account's start, leading to the Time Log; the browser tab
 * says the same. On a phone it sits just above the tab bar, on a laptop in the
 * bottom corner. It has no Stop: the Time Log is one tap away, and Stop there
 * is held until the account has been asked (D2).
 *
 * Drawn once by `AppFrame`, which stays mounted from page to page, so the chip
 * does not blink when you move around. `active` is false on the Time Log, which draws
 * its own clock and its own tab title.
 */
export function TimerOnOtherPages({ active }: { active: boolean }) {
  const { timer, serverOffset } = useAccountTimer(active)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!active || !timer) return
    setNow(Date.now())
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [active, timer])

  const seconds = timer ? Math.max(0, Math.floor((now + serverOffset - Date.parse(timer.startedAt)) / 1000)) : 0
  const name = timer ? timer.description.trim() || "(no description)" : ""
  const clock = formatClock(seconds)
  const shown = active && timer ? { name, clock } : null
  useTabTitleClock(shown)

  if (!shown) return null
  return (
    <>
      {/* room under the page's last line on a phone, where the chip covers the bottom */}
      <div className="h-14 sm:hidden" aria-hidden />
      <Link
        href={ROUTES.time}
        data-testid="running-timer-pill"
        aria-label={`Timer running: ${shown.name}, ${shown.clock}. Open the Time Log.`}
        className="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)] z-30 flex min-h-11 items-center gap-2 rounded-full border border-primary/40 bg-card px-4 py-2 text-sm text-foreground shadow-md sm:inset-x-auto sm:bottom-4 sm:right-4 sm:max-w-xs"
      >
        <span className="size-2 shrink-0 animate-pulse rounded-full bg-primary motion-reduce:animate-none" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{shown.name}</span>
        <span className="tabular-nums text-primary">{shown.clock}</span>
      </Link>
    </>
  )
}

/**
 * THE BROWSER TAB SAYS "0:25:03 · Writing" WHILE THE TIMER RUNS, like the Time Log's own tab.
 *
 * The next page writes its own title as you move around, so what this last
 * wrote is remembered and anything else found there is that page's title, kept
 * and put back when the timer stops.
 */
function useTabTitleClock(shown: { name: string; clock: string } | null) {
  const written = useRef<string | null>(null)
  const pageTitle = useRef<string | null>(null)
  const text = shown ? `${shown.clock} · ${shown.name}` : null
  useEffect(() => {
    if (document.title !== written.current) pageTitle.current = document.title
    if (text === null) {
      if (written.current !== null && pageTitle.current !== null) document.title = pageTitle.current
      written.current = null
      return
    }
    document.title = text
    written.current = text
  }, [text])

  useEffect(
    () => () => {
      if (written.current !== null && document.title === written.current && pageTitle.current !== null) document.title = pageTitle.current
    },
    [],
  )
}
