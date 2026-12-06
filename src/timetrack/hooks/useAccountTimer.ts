"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { STORAGE_KEY } from "../config"
import type { OpeningProof } from "../openingProof"

/** What the account says is running: the Time Log's opening proof, minus the clock it was read at */
export type AccountTimer = NonNullable<OpeningProof["timer"]>

/** The pages ask again this often while they are in front of you; a focus, a return to the tab or a page change asks at once */
const ASK_EVERY_MS = 60_000
/** Leaving the Time Log: its last upload is still on its way, so ask again once it should have landed */
const ASK_AGAIN_AFTER_LEAVING_MS = 2_500

/**
 * THE ACCOUNT'S RUNNING TIMER, FOR EVERY PAGE BUT THE TIME LOG.
 *
 * The owner (2026-12-06): he wants to see the time running from any page.
 * Nothing is drawn from a guess: the answer is the account's (`/api/timetrack/running`), asked on opening a
 * page, on every page change, when the tab comes back, and each minute. The
 * one exception is leaving the Time Log, where this browser's own copy has just
 * been in front of him and is shown until the account's answer arrives.
 *
 * `null`: nothing is running. `undefined`: not known yet, or signed out.
 * The clock is the account's start against the server's time (the answer's
 * `readAt`), so a phone and a laptop with clocks minutes apart show one time.
 */
export function useAccountTimer(active: boolean): { timer: AccountTimer | null | undefined; serverOffset: number } {
  const [answer, setAnswer] = useState<{ timer: AccountTimer | null; offset: number } | undefined>(undefined)
  const signedOut = useRef(false)
  const wasActive = useRef(active)
  const sequence = useRef(0)

  const ask = useCallback(async () => {
    if (signedOut.current) return
    const mine = ++sequence.current
    try {
      const response = await fetch("/api/timetrack/running", { cache: "no-store" })
      if (response.status === 401) {
        signedOut.current = true
        setAnswer(undefined)
        return
      }
      if (!response.ok) return
      const body = (await response.json()) as OpeningProof
      if (mine !== sequence.current) return
      setAnswer({ timer: body.timer, offset: body.readAt - Date.now() })
    } catch {
      // offline or a bad moment: what was shown stays
    }
  }, [])

  useEffect(() => {
    if (!active) {
      wasActive.current = false
      return
    }
    const cameFromTheTimeLog = !wasActive.current
    wasActive.current = true
    let again: ReturnType<typeof setTimeout> | undefined
    if (cameFromTheTimeLog) {
      const own = copyInThisBrowser()
      if (own !== undefined) setAnswer({ timer: own, offset: 0 })
      again = setTimeout(() => void ask(), ASK_AGAIN_AFTER_LEAVING_MS)
    }
    void ask()
    const askNow = () => {
      if (document.visibilityState !== "hidden") void ask()
    }
    const interval = setInterval(askNow, ASK_EVERY_MS)
    document.addEventListener("visibilitychange", askNow)
    window.addEventListener("focus", askNow)
    window.addEventListener("online", askNow)
    return () => {
      if (again) clearTimeout(again)
      clearInterval(interval)
      document.removeEventListener("visibilitychange", askNow)
      window.removeEventListener("focus", askNow)
      window.removeEventListener("online", askNow)
    }
  }, [active, ask])

  return { timer: answer?.timer, serverOffset: answer?.offset ?? 0 }
}

/**
 * The running timer in this browser's saved Time Log copy, for the moment after leaving it.
 * `undefined` when there is no readable copy.
 */
function copyInThisBrowser(): AccountTimer | null | undefined {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return undefined
    const saved = JSON.parse(raw) as { entries?: { id: string; start: string; description: string; projectId: string | null; billable: boolean; duration: number; serverDeletedAt?: string | null }[]; projects?: { id: string; name: string }[] }
    const running = saved.entries?.find((e) => e.duration < 0 && !e.serverDeletedAt)
    if (!running) return null
    const projectName = saved.projects?.find((p) => p.id === running.projectId)?.name ?? null
    return { id: running.id, startedAt: running.start, description: running.description, projectName, billable: running.billable }
  } catch {
    return undefined
  }
}
