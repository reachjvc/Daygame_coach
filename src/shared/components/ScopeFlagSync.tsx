"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { syncFullFlag } from "@/src/shared/siteScope"

/**
 * Keeps `<html data-full>` in step with the scope cookie after every move
 * inside the site (src/shared/siteScope.ts, `syncFullFlag`). Draws nothing.
 */
export function ScopeFlagSync() {
  const pathname = usePathname()
  useEffect(() => {
    syncFullFlag()
  }, [pathname])
  return null
}
