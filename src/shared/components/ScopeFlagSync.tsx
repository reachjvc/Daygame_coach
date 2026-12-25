"use client"

import { lazy, Suspense, useEffect, useSyncExternalStore, type ComponentType } from "react"
import { usePathname } from "next/navigation"
import { switchView, syncFullFlag, type SiteView } from "@/src/shared/siteScope"

/** Fetched only where it is drawn. No signal: no switch this time, and the page stays whole. */
const ViewSwitch = lazy<ComponentType<{ view: SiteView }>>(() => import("./ViewSwitch").catch(() => ({ default: () => null })))

const noSubscription = () => () => {}
const viewNow = () => switchView(document.cookie)
const onServer = () => null

/**
 * Keeps `<html data-full>` in step with the scope cookie after every move
 * inside the site (src/shared/siteScope.ts, `syncFullFlag`), and draws the
 * owner's switch in a browser that has it. For everyone else it draws nothing.
 */
export function ScopeFlagSync() {
  // Also what makes this read the cookie again after a move, as after signing in.
  const pathname = usePathname()
  const view = useSyncExternalStore(noSubscription, viewNow, onServer)
  useEffect(() => {
    syncFullFlag()
  }, [pathname])
  return view ? (
    <Suspense fallback={null}>
      <ViewSwitch view={view} />
    </Suspense>
  ) : null
}
