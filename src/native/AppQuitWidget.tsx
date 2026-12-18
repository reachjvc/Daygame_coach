"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { isApp } from "./appMode"

/**
 * THE "DAYS SINCE QUITTING" WIDGET ON THE PHONE'S HOME SCREEN (Plans/app.md,
 * step 8): the site's side.
 *
 * Inside the phone app only: loads `public/app-widget.js`, which finds the day
 * the user started quitting and hands it to the app, so the widget can count
 * the days by itself. Mounted in the root layout, and looks again on every page
 * change (so a log in or log out is seen at once; a log out empties the widget).
 * The quit pages, which are not Next pages, load the same script themselves
 * (`public/quit-tool.html`). On the website nothing is loaded.
 */
export const APP_WIDGET_SCRIPT = "/app-widget.js"

type WidgetWindow = Window & { __quitWidgetRun?: () => void }

export function AppQuitWidget() {
  const pathname = usePathname()
  useEffect(() => {
    if (!isApp()) return
    const w = window as WidgetWindow
    if (w.__quitWidgetRun) return w.__quitWidgetRun()
    const script = document.createElement("script")
    script.src = APP_WIDGET_SCRIPT
    script.async = true
    document.head.appendChild(script)
  }, [pathname])
  return null
}
