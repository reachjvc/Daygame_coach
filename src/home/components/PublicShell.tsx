import Link from "next/link"
import type { ReactNode } from "react"
import { AppFrame } from "@/components/AppFrame"
import { AppHeader } from "@/components/AppHeader"
import { BRAND } from "@/src/shared/brand"
import { ROUTES } from "@/src/shared/routes"
import { FULL_ONLY } from "@/src/shared/siteScope"

/**
 * THE FRAME OF THE PUBLIC PAGES: the front page, Life, Dating and
 * Prices (Plans/rebrand-10kdaysclub.md, Phase 5).
 *
 * Signed in, a page wears the app's frame like every other page, so its
 * navigation cannot drift from the tab bar's; signed out, it has the sales
 * header (sign in, get started). Every one ends on the same footer (W14).
 *
 * It is exactly as tall as the room the frame leaves (the phone bar, or the
 * header row between 640 and 1024px), so a short page such as the front page
 * fits one screen with its footer at the bottom. `plain`: no bars around it.
 */
export function PublicShell({ isLoggedIn, plain = false, children }: { isLoggedIn: boolean; plain?: boolean; children: ReactNode }) {
  const height = isLoggedIn
    ? "min-h-[calc(100dvh-4rem-env(safe-area-inset-bottom,0px))] sm:min-h-[calc(100dvh-4rem-1px)] lg:min-h-dvh"
    : "min-h-dvh"
  const page = (
    <div className={`relative flex flex-col bg-background ${height}`}>
      {!isLoggedIn && <AppHeader plain={plain} />}
      {children}
      <footer className={`relative mt-auto ${plain ? "py-0" : "py-3"} ${plain ? "" : "border-t border-border bg-card"}`} data-testid="public-footer">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 text-sm text-muted-foreground">
          <span>&copy; 2026 {BRAND.name}</span>
          {/* Prices are not in the launch site, and the phone app sells nothing (Plans/app.md, Q2). */}
          <Link href={ROUTES.pricing} className="inline-flex min-h-11 min-w-11 items-center justify-center text-foreground underline underline-offset-4" {...FULL_ONLY}>Prices</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center text-foreground underline underline-offset-4">Privacy</Link>
        </div>
      </footer>
    </div>
  )
  return isLoggedIn ? <AppFrame>{page}</AppFrame> : page
}
