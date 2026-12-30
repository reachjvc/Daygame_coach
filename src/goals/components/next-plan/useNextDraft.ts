"use client"

/**
 * THE DRAFT OF THE NEXT PLAN, saved to the account answer by answer.
 *
 * What the account has not confirmed is kept in this browser (`plan-next-unsent:<account>`) from the moment it is
 * typed, and laid over the draft on the next visit (`nextDraftUnsent.ts`). An answer leaves it only when the account has
 * taken that very text.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import type { NsPlan } from "@/src/goals/types"
import { answersTaken, answersToSend, keepAnswers } from "@/src/goals/nextDraftUnsent"
import { draftPatchSchema, mergeDraft, type NextDraft } from "@/src/goals/nextPlanService"
import { fetchNextPlan, sendDraft, type DraftPatch } from "@/src/goals/nextPlanClient"
import { backoffMs } from "@/src/goals/lifePlanSync"

const WAIT_MS = 700

/** One send at a time in this page, whichever screen started it: an older text never lands after a newer one. */
let line: Promise<unknown> = Promise.resolve()
function inLine<T>(send: () => Promise<T>): Promise<T> {
  const next = line.then(send, send)
  line = next.catch(() => undefined)
  return next
}

export interface NextDraftState {
  /** Null until the account has answered. */
  data: { plan: NsPlan | null; today: string } | null
  failed: boolean
  draft: NextDraft
  saving: "saved" | "saving" | "failed" | "refused"
  answer: (patch: DraftPatch) => void
  /** Send what is waiting now; true when the account holds everything. */
  flush: () => Promise<boolean>
  reload: () => void
}

export function useNextDraft(account: string): NextDraftState {
  const [data, setData] = useState<NextDraftState["data"]>(null)
  const [failed, setFailed] = useState(false)
  const [draft, setDraft] = useState<NextDraft>({})
  const [saving, setSaving] = useState<NextDraftState["saving"]>("saved")
  const [asked, setAsked] = useState(0)
  const unsent = useRef<DraftPatch>({})
  const timer = useRef<number | undefined>(undefined)
  const open = useRef<Promise<boolean> | null>(null)
  const tries = useRef(0)

  /** What the account holds, as far as this page knows. */
  const held = useRef<NextDraft>({})
  const gone = useRef(false)

  const flush = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(timer.current)
    for (;;) {
      if (open.current) {
        if (!(await open.current)) return false
        continue
      }
      // An answer that is too long waits for an edit, and never holds the others back.
      const waiting = Object.entries(unsent.current)
      const fits = waiting.filter(([k, v]) => draftPatchSchema.safeParse({ [k]: v }).success)
      if (waiting.length === 0) return true
      if (fits.length === 0) {
        setSaving("refused")
        return false
      }
      const patch: DraftPatch = Object.fromEntries(fits)
      setSaving("saving")
      open.current = (async () => {
        const said = await inLine(() => sendDraft(account, patch, document.visibilityState === "hidden"))
        if (said !== "saved") {
          setSaving(said)
          // Refused text waits for an edit; anything else is tried again, with a growing wait. A screen that was left
          // tries no more: the answers are kept, and the next visit sends them.
          if (said === "failed" && !gone.current) timer.current = window.setTimeout(() => void flush(), backoffMs(++tries.current))
          return false
        }
        tries.current = 0
        held.current = mergeDraft(held.current, patch)
        for (const [k, v] of Object.entries(patch)) if (unsent.current[k] === v) delete unsent.current[k]
        answersTaken(account, patch)
        setSaving(Object.keys(unsent.current).length === 0 ? "saved" : "saving")
        return true
      })()
      const ok = await open.current
      open.current = null
      if (!ok) return false
    }
  }, [account])

  useEffect(() => {
    let left = false
    void fetchNextPlan(account).then((got) => {
      if (left) return
      if (!got) { setFailed(true); return }
      held.current = got.draft
      unsent.current = { ...answersToSend(account, got.draft), ...unsent.current }
      setDraft(mergeDraft(got.draft, unsent.current))
      setData({ plan: got.plan, today: got.today })
      void flush()
    })
    return () => { left = true }
  }, [account, asked, flush])

  const answer = useCallback((patch: DraftPatch) => {
    unsent.current = { ...unsent.current, ...patch }
    keepAnswers(account, patch, held.current)
    setDraft((d) => mergeDraft(d, patch))
    setSaving("saving")
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void flush(), WAIT_MS)
  }, [account, flush])

  useEffect(() => {
    gone.current = false
    const hide = () => { if (document.visibilityState === "hidden") void flush() }
    const online = () => void flush()
    document.addEventListener("visibilitychange", hide)
    window.addEventListener("online", online)
    return () => {
      document.removeEventListener("visibilitychange", hide)
      window.removeEventListener("online", online)
      gone.current = true
      void flush()
    }
  }, [flush])

  return { data, failed, draft, saving, answer, flush, reload: () => { setFailed(false); setAsked((n) => n + 1) } }
}
