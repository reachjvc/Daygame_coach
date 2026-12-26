"use client"

import { useEffect, useRef, useState } from "react"
import { RotateCcw } from "lucide-react"
import { useRouter } from "next/navigation"

import { SiteLink } from "@/components/SiteLink"
import { Button } from "@/components/ui/button"
import { PublicShell } from "@/src/home/components/PublicShell"
import { startFilm, type Beat, type Film, type Moment } from "@/src/home/frontFilm"
import { ROUTES } from "@/src/shared/routes"

interface HomePageProps {
  isLoggedIn?: boolean
}

/** The words over each part of the film; the last part is the page's own headline. */
const LINES: Record<Exclude<Beat, "top">, [string, string]> = {
  push: ["You tried willpower.", "It rolled right back."],
  lie: ["You’re not weak.", "You’re pushing a lie."],
  break: ["Break the lie.", "Not yourself."],
  climb: ["Now quitting", "feels lighter."],
}

/**
 * THE FRONT PAGE: one screen that sells the quit tools with a short film
 * (his ask, 2026-12-26: "something that really sells it ... a really cool
 * animation"). The film is `src/home/frontFilm.ts`; the button is there from
 * the first second. No "10,000 days", no Life or Dating: those keep their own
 * pages. Someone who asked for less motion gets the last picture at once.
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

  const canvas = useRef<HTMLCanvasElement>(null)
  const film = useRef<Film | null>(null)
  const [beat, setBeat] = useState<Moment | null>(null)
  useEffect(() => {
    if (!canvas.current) return
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    film.current = startFilm(canvas.current, setBeat, still)
    if (!film.current) setBeat("top")
    return () => film.current?.stop()
  }, [])
  const done = beat === "top"
  /* The second line of the first scene comes when the stone rolls back, not before. */
  const scene = beat === "slip" || beat === null ? "push" : beat

  return (
    <PublicShell isLoggedIn={isLoggedIn} plain>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <noscript><style>{"[data-front-end]{opacity:1!important}[data-front-line]{display:none}"}</style></noscript>
      <main className="relative flex flex-1 flex-col items-center px-4 pb-2 text-center sm:px-8" data-beat={beat ?? "start"}>
        <div className="relative w-full max-w-3xl flex-1 pt-3 sm:pt-6">
          <div data-front-end className={`transition-opacity duration-700 ${done ? "opacity-100" : "opacity-0"}`}>
            <h1 className="text-[min(14.9vw,3.75rem)] font-bold leading-none tracking-tighter text-foreground sm:text-8xl">
              Quit <span className="whitespace-nowrap text-primary">for good.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-sm text-balance text-lg leading-snug text-foreground sm:max-w-xl sm:text-xl">
              Break the lies that keep you hooked on nicotine, alcohol, weed, porn, gambling or gaming.
            </p>
          </div>
          {scene !== "top" && (
            <p key={scene} data-front-line aria-hidden="true" className="absolute inset-x-0 top-3 text-[min(9.8vw,2.25rem)] font-bold leading-tight tracking-tight text-foreground sm:top-6 sm:text-6xl">
              <span className="block animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-500">{LINES[scene][0]}</span>
              {beat !== null && beat !== "push" && <span style={{ animationDelay: beat === "slip" ? "0s" : "0.7s" }} className="block text-primary animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-500">{LINES[scene][1]}</span>}
            </p>
          )}
          {beat === "lie" && (
            <button type="button" onClick={() => film.current?.strike()} data-testid="front-break" className="absolute inset-x-0 bottom-0 top-28 flex items-end justify-center">
              <span className="mb-2 animate-pulse rounded-full bg-background/80 px-4 py-2 text-base font-semibold text-foreground">Tap to break it</span>
            </button>
          )}
          {done && (
            <button type="button" onClick={() => film.current?.replay()} aria-label="Play again" className="absolute bottom-0 right-0 flex size-11 items-center justify-center rounded-full bg-background/60 text-foreground">
              <RotateCcw className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <Button asChild size="lg" className="mt-3 h-14 w-full max-w-sm text-lg font-semibold sm:h-14 sm:text-lg" data-testid="front-start">
          <SiteLink href={ROUTES.quit}>Start free</SiteLink>
        </Button>
        <p className="mt-2 text-sm text-foreground">Free. No account needed.</p>
      </main>
    </PublicShell>
  )
}
