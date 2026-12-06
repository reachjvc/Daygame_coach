"use client"

import { useCallback, useEffect, useRef } from "react"

/**
 * EDITS WAIT WHILE THE SCREEN DRAWS A PICTURE OF THE ACCOUNT'S TIMER.
 *
 * `showAccountTimer` draws the account's running timer for the seconds before
 * the account's full answer. The saved copy does not hold that entry yet, so an
 * edit made then (a rename, a project) would find nothing to change and be
 * lost. While `holding`, edits are kept in order; when it lifts they are
 * applied to the saved copy, which by then is the account's.
 */
export function useHeldEdits<S>(setState: (updater: (current: S) => S) => void, holding: boolean) {
  const held = useRef<((current: S) => S)[]>([])
  const holdingNow = useRef(holding)
  holdingNow.current = holding

  const edit = useCallback(
    (updater: (current: S) => S) => {
      if (holdingNow.current) held.current.push(updater)
      else setState(updater)
    },
    [setState],
  )

  useEffect(() => {
    if (holding || held.current.length === 0) return
    const waiting = held.current
    held.current = []
    for (const updater of waiting) setState(updater)
  }, [holding, setState])

  return edit
}
