"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { isApp } from "@/src/native/appMode"
import { placeOfPath } from "@/src/visits/paths"

/**
 * THE VISITOR COUNT FOR THE REST OF THE SITE (the quit tool counts its own screens: src/quit/page/js/09-count.js).
 * Each page opened is sent to /api/visits as one step of an anonymous visit. The visit's id lives in this module's
 * memory only, never in a cookie or the phone's storage, so a reload starts a new visit. Nothing is sent off the
 * live site's https, or when the browser asks not to be tracked. Draws nothing.
 */

let visit: { id: string; t0: number; first: boolean } | null = null

function allowed(): boolean {
  if (location.protocol !== "https:") return false
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  return !(nav.globalPrivacyControl === true || nav.doNotTrack === "1")
}

function send(pathname: string) {
  if (!allowed() || typeof crypto?.randomUUID !== "function") return
  if (!visit) visit = { id: crypto.randomUUID(), t0: performance.now(), first: true }
  const body: Record<string, unknown> = {
    id: visit.id,
    kind: "site",
    steps: [[Math.round(performance.now() - visit.t0), "p", "", placeOfPath(pathname), visit.first && isApp() ? "app" : ""]],
  }
  if (visit.first) {
    const src = new URLSearchParams(location.search).get("src")
    if (src && /^[a-z0-9-]{1,20}$/.test(src)) body.src = src
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : ""
      if (host && host !== location.hostname) body.ref = host
    } catch {
      // an odd referrer is left out
    }
    visit.first = false
  }
  void fetch("/api/visits", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {})
}

export function VisitCounter() {
  const pathname = usePathname()
  useEffect(() => {
    try {
      if (pathname) send(pathname)
    } catch {
      // counting must never break a page
    }
  }, [pathname])
  return null
}
