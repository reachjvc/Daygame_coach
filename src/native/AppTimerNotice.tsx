"use client"

import { useEffect } from "react"
import { isApp } from "./appMode"

/** The app's native part (mobile/android/.../TimerNoticePlugin.java), as the page sees it. */
type TimerNoticePlugin = {
  show(options: { startedAt: number; title: string }): Promise<void>
  hide(): Promise<void>
}
/** What the app puts on `window` (checked on the emulator, 2026-12-11: `Plugins` holds every native part; `registerPlugin` is not there). */
type CapacitorGlobal = {
  isPluginAvailable?: (name: string) => boolean
  Plugins?: { TimerNotice?: TimerNoticePlugin }
}

/** How often the page checks the account's timer while the app is open. */
const EVERY_MS = 15_000

/**
 * THE RUNNING TIMER ON THE PHONE'S LOCK SCREEN (Plans/app.md, step 7).
 *
 * Inside the phone app only: keeps one notification in step with the
 * account's running timer, so its clock shows with the app closed and the
 * phone in a pocket (the phone counts it, from the timer's start). Reads the
 * same answer as the timer chip on other pages (`/api/timetrack/running`),
 * when a page opens, every 15 s, and whenever the app comes back to the front.
 *
 * Asks the app first whether it has this part, so an older app without it
 * simply shows nothing (Plans/app.md, "Old apps on people's phones").
 *
 * Known limit: a timer stopped on another device while the app is closed
 * keeps counting on this lock screen until the app is next opened.
 */
export function AppTimerNotice() {
  useEffect(() => {
    if (!isApp()) return
    const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor
    const notice = cap?.isPluginAvailable?.("TimerNotice") ? cap.Plugins?.TimerNotice : undefined
    if (!notice) return

    let shown = ""
    let busy = false
    // "Don't allow" is final until the app is opened again: never ask every 15 s.
    let refused = false
    const sync = async () => {
      if (busy || refused) return
      busy = true
      try {
        const res = await fetch("/api/timetrack/running", { cache: "no-store" })
        // Signed out: no timer is anyone's on this phone any more.
        const body = res.status === 401 ? { timer: null } : res.ok ? await res.json() : undefined
        if (!body) return
        const timer = body.timer as { id: string; startedAt: string; description: string } | null
        const key = timer ? `${timer.id}|${timer.startedAt}|${timer.description}` : "none"
        if (key === shown) return
        if (timer) await notice.show({ startedAt: Date.parse(timer.startedAt), title: timer.description.trim() || "Timer running" })
        else await notice.hide()
        shown = key
      } catch (error) {
        if (String((error as { message?: string })?.message ?? error).includes("not allowed")) refused = true
        // Otherwise no signal: try again on the next check.
      } finally {
        busy = false
      }
    }

    sync()
    const every = setInterval(sync, EVERY_MS)
    document.addEventListener("visibilitychange", sync)
    return () => {
      clearInterval(every)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [])
  return null
}
