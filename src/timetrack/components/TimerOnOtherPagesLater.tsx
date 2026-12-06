"use client"

import { lazy, Suspense, useEffect, useState } from "react"

/**
 * The chip's code and its first question to the account wait until the page has
 * settled, so the running timer never adds to what a page must download to
 * show its first screen (a budget with a test, `role-models.spec.ts`).
 * Everything the chip needs arrives in its own file, once, after this wait.
 */
const TimerOnOtherPages = lazy(() =>
  import("./TimerOnOtherPages")
    .then((m) => ({ default: m.TimerOnOtherPages }))
    // No signal when it loads, or a build that is gone: no chip, and the page it sits on is none the wiser.
    .catch(() => ({ default: () => null })),
)

/** Past the browser's own "nothing left to load" quiet, so the first screen is complete first */
export const SHOW_AFTER_SETTLING_MS = 2000

export function TimerOnOtherPagesLater({ active }: { active: boolean }) {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const wait = setTimeout(() => setSettled(true), SHOW_AFTER_SETTLING_MS)
    return () => clearTimeout(wait)
  }, [])
  if (!settled) return null
  return (
    <Suspense fallback={null}>
      <TimerOnOtherPages active={active} />
    </Suspense>
  )
}
