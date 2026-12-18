"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { isApp } from "./appMode"
import { PLAY_STORE_URL, isBelowMinimum } from "./appVersion"

/** What the app's own "App" part answers (Capacitor's @capacitor/app, already inside every build). */
type AppInfoPlugin = { getInfo(): Promise<{ build?: string | number }> }
type CapacitorGlobal = { Plugins?: { App?: AppInfoPlugin } }

/**
 * "PLEASE UPDATE" FOR AN APP TOO OLD FOR THE SITE (Plans/app.md, drift rule 5).
 *
 * Inside the phone app only: asks the app for its build number and, when it is
 * below MIN_APP_BUILD (./appVersion.ts), covers the whole screen with a short
 * message and a link to the store. Shows nothing on the website, nothing while
 * the number is unknown, and nothing for an app at or above the minimum.
 */
export function AppUpdateGate() {
  const [tooOld, setTooOld] = useState(false)
  useEffect(() => {
    if (!isApp()) return
    const app = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor?.Plugins?.App
    if (!app?.getInfo) return
    app
      .getInfo()
      .then((info) => setTooOld(isBelowMinimum(info?.build)))
      .catch(() => {
        // Unknown build: show the page, never a wall.
      })
  }, [])
  if (!tooOld) return null
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="update-title"
      className="fixed inset-0 z-[10000] flex flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground"
    >
      <h1 id="update-title" className="text-2xl font-bold">
        Please update
      </h1>
      <p className="max-w-sm text-muted-foreground">This version of the app is too old for the site. Update it from the store to keep going.</p>
      <Button asChild size="lg">
        <a href={PLAY_STORE_URL}>Update in the store</a>
      </Button>
    </div>
  )
}
