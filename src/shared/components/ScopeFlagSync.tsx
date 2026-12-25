"use client"

import { useEffect, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"
import { chooseScope, hasFullCookie, hasSwitchCookie, syncFullFlag } from "@/src/shared/siteScope"

type View = "full" | "launch"

const noSubscription = () => () => {}
/** Which view this browser is on, or null for everyone who gets no switch. */
const viewNow = (): View | null => (hasSwitchCookie(document.cookie) ? (hasFullCookie(document.cookie) ? "full" : "launch") : null)
const onServer = () => null

/**
 * Keeps `<html data-full>` in step with the scope cookie after every move
 * inside the site (src/shared/siteScope.ts, `syncFullFlag`), and draws the
 * owner's switch between his view and the visitor's (`SWITCH_COOKIE`). For
 * everyone else it draws nothing.
 */
export function ScopeFlagSync() {
  // Also what makes this read the cookie again after a move, as after signing in.
  const pathname = usePathname()
  const view = useSyncExternalStore(noSubscription, viewNow, onServer)
  useEffect(() => {
    syncFullFlag()
  }, [pathname])
  if (!view) return null

  const change = () => {
    chooseScope(view === "full" ? "launch" : "full")
    // A full load: the server decides which pages open, and sends a page outside the visitor's site Home.
    window.location.reload()
  }
  // A slim tab on the left edge, so it covers no button and moves nothing on the page being checked.
  return (
    <button
      type="button"
      onClick={change}
      data-testid="view-switch"
      aria-label={view === "full" ? "You see your view. Switch to the visitor view" : "You see the visitor view. Switch to your view"}
      className={`fixed left-0 top-1/2 z-50 w-4 !min-w-0 flex items-center justify-center -translate-y-1/2 rotate-180 rounded-l-md border border-r-0 border-border pt-3 pr-0 pb-3 pl-0 text-[10px] font-semibold leading-none shadow-md [writing-mode:vertical-rl] ${view === "full" ? "bg-card text-muted-foreground" : "bg-primary text-primary-foreground"}`}
    >
      {view === "full" ? "My view" : "Visitor view"}
    </button>
  )
}
