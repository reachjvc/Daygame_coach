"use client"

import { useEffect } from "react"
import { isApp } from "./appMode"
import { interceptDownloadClicks, type FileSaver } from "./saveDownload"

/** What the app puts on `window` (same shape as AppTimerNotice.tsx reads). */
type CapacitorGlobal = {
  isPluginAvailable?: (name: string) => boolean
  Plugins?: { FileSave?: FileSaver }
}

/**
 * Inside the phone app only: a download button (Time Log export, calendar
 * file, belief card) saves the file to the phone's Downloads folder. Without
 * this the app's browser silently ignores the click. Asks the app first
 * whether it has this part, so an older app simply behaves as before.
 * See src/native/saveDownload.ts.
 */
export function AppDownloads() {
  useEffect(() => {
    if (!isApp()) return
    const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor
    const saver = cap?.isPluginAvailable?.("FileSave") ? cap.Plugins?.FileSave : undefined
    if (!saver) return
    return interceptDownloadClicks(HTMLAnchorElement.prototype, saver, () => window.alert("The file could not be saved. Please try again."))
  }, [])
  return null
}
