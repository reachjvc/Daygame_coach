"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef } from "react"
import { isApp } from "./appMode"
import { stopFromNotice } from "./stopFromNotice"

/** The app's native part (mobile/android/.../TimerNoticePlugin.java), as the page sees it. */
type TimerNoticePlugin = {
  show(options: { startedAt: number; title: string }): Promise<void>
  hide(): Promise<void>
  /** Was the notification's Stop tapped? The tap time (ms), once; `{}` when not. Missing on an older app. */
  takeStopRequest?(): Promise<{ tappedAt?: number }>
  /** "stopRequested": the app was open when Stop was tapped. Missing on an older app. */
  addListener?(event: "stopRequested", handler: () => void): Promise<{ remove(): Promise<void> }> | { remove(): Promise<void> }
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
 * Its Stop button: the app hands over the tap (`takeStopRequest`, and a
 * "stopRequested" nudge when the app was already open); the page then stops
 * the account's timer through `stopFromNotice`, once. The tap's time is kept
 * until the stop has gone through, so no signal does not lose it.
 *
 * Known limit: a timer stopped on another device while the app is closed
 * keeps counting on this lock screen until the app is next opened.
 */
export function AppTimerNotice() {
  // After a Stop from the notification the screen in front must say stopped too (Home's card is drawn by the server).
  const router = useRouter()
  const refreshPage = useRef(router.refresh)
  refreshPage.current = router.refresh
  useEffect(() => {
    if (!isApp()) return
    const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor
    const notice = cap?.isPluginAvailable?.("TimerNotice") ? cap.Plugins?.TimerNotice : undefined
    if (!notice) return

    let shown = ""
    let busy = false
    // "Don't allow" is final until the app is opened again: never ask every 15 s.
    let refused = false
    // A Stop tap (its time) not yet sent: kept across checks until the server has answered.
    let stopTapAt: number | null = null
    // A check was asked for while one ran (the Stop nudge): run once more when it ends.
    let again = false
    const sync = async () => {
      if (refused) return
      if (busy) {
        again = true
        return
      }
      busy = true
      try {
        const res = await fetch("/api/timetrack/running", { cache: "no-store" })
        // Signed out: no timer is anyone's on this phone any more.
        const body = res.status === 401 ? { timer: null } : res.ok ? await res.json() : undefined
        if (!body) return
        const timer = body.timer as { id: string; startedAt: string; description: string } | null
        const tap = (await notice.takeStopRequest?.())?.tappedAt
        if (typeof tap === "number" && stopTapAt === null) stopTapAt = tap
        if (stopTapAt !== null) {
          const outcome = await stopFromNotice(stopTapAt, timer)
          if (outcome === "retry") return
          stopTapAt = null
          if (outcome === "done") {
            // The account's timer is stopped: the notice goes now, not on the next check.
            await notice.hide()
            shown = "none"
            // The timer chip asks the account again on a focus (useAccountTimer), the page re-reads its server parts.
            window.dispatchEvent(new Event("focus"))
            refreshPage.current()
            return
          }
        }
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
        if (again) {
          again = false
          void sync()
        }
      }
    }

    sync()
    let nudge: { remove(): Promise<void> } | undefined
    let cleaned = false
    Promise.resolve(notice.addListener?.("stopRequested", () => void sync()))
      .then((handle) => {
        if (cleaned) void handle?.remove()
        else nudge = handle
      })
      .catch(() => undefined)
    const every = setInterval(sync, EVERY_MS)
    document.addEventListener("visibilitychange", sync)
    return () => {
      cleaned = true
      void nudge?.remove()
      clearInterval(every)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [])
  return null
}
