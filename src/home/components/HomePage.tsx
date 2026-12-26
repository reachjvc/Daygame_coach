"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

import { SiteLink } from "@/components/SiteLink"
import { Button } from "@/components/ui/button"
import { PublicShell } from "@/src/home/components/PublicShell"
import { ROUTES } from "@/src/shared/routes"

interface HomePageProps {
  isLoggedIn?: boolean
}

/**
 * THE FRONT PAGE: one screen, one thing to do, the quit tools (his ask,
 * 2026-12-26: no "10,000 days", really crisp, only the quit tools). Life and
 * Dating keep their own pages (`LifePage`, `DatingPage`), prices theirs
 * (`/pricing`); Life and Dating are linked from Backstage, not from here.
 */
export function HomePage({ isLoggedIn = false }: HomePageProps) {
  const router = useRouter()
  /* The prices used to sit on this page at `#pricing`, and old links, bookmarks
     and the installed app may still ask for them there. Send them on. */
  useEffect(() => {
    const go = () => {
      if (window.location.hash === "#pricing") router.replace(ROUTES.pricing)
    }
    go()
    window.addEventListener("hashchange", go)
    return () => window.removeEventListener("hashchange", go)
  }, [router])

  return (
    <PublicShell isLoggedIn={isLoggedIn} plain>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center sm:px-8">
        <h1 className="text-7xl font-bold leading-none tracking-tighter text-foreground sm:text-8xl">
          Quit <span className="block whitespace-nowrap text-primary sm:inline">for good.</span>
        </h1>
        <p className="mt-6 max-w-md text-balance text-lg leading-relaxed text-muted-foreground sm:mt-8 sm:max-w-xl sm:text-xl">
          Free tools for quitting nicotine, alcohol, weed, porn, gaming and more.
        </p>
        <Button asChild size="lg" className="mt-10 h-14 w-full max-w-xs text-lg font-semibold sm:h-14 sm:text-lg" data-testid="front-start">
          <SiteLink href={ROUTES.quit}>Start now</SiteLink>
        </Button>
      </main>
    </PublicShell>
  )
}
