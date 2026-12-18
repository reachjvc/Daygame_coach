"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** A page drawn this long before it shows is the browser's memory of an earlier visit, not a fresh one */
export const REOPENED_AFTER_MS = 5_000

/**
 * HOME COMES BACK AS IT WAS WHEN YOU LEFT IT.
 *
 * The Time Log's back arrow steps back in the browser's history, and Next hands a page
 * back from memory on back and forward. So the Time card said "No timer running" over a
 * running timer (Time Log QA v2-r3-01). `renderedAt` is when the server drew this page;
 * when it shows much later, ask the server again, once. A page that is fresh stays alone.
 */
export function RefreshWhenReopened({ renderedAt }: { renderedAt: number }) {
  const router = useRouter()
  useEffect(() => {
    if (Date.now() - renderedAt > REOPENED_AFTER_MS) router.refresh()
    // once per showing: a refresh keeps this component, and its new `renderedAt` is fresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
