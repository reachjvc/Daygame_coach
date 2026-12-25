"use client"

import { chooseScope, type SiteView } from "@/src/shared/siteScope"

/**
 * The owner's switch between his view and the visitor's (src/shared/siteScope.ts, `SWITCH_COOKIE`).
 * A file of its own so that only his browser downloads it (`ScopeFlagSync`).
 */
export default function ViewSwitch({ view }: { view: SiteView }) {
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
