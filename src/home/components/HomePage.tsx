"use client"

import { useEffect, useRef, useState } from "react"
import { RotateCcw } from "lucide-react"
import { useRouter } from "next/navigation"

import { SiteLink } from "@/components/SiteLink"
import { Button } from "@/components/ui/button"
import { PublicShell } from "@/src/home/components/PublicShell"
import { startFilm, type Film, type Moment } from "@/src/home/frontFilm"
import { PLACES } from "@/src/home/frontPlaces"
import { ROUTES } from "@/src/shared/routes"

interface HomePageProps {
  isLoggedIn?: boolean
}

/** The words over each part of the film; the last part is the page's own headline. */
const LINES: Record<Exclude<Moment, "top" | "slip">, readonly [string, string]> = {
  push: ["You tried willpower.", "It rolled right back."],
  lie: ["What keeps", "you going back?"],
  break: ["Break the lie.", ""],
  climb: ["Now quitting", "feels lighter."],
  torch0: ["Plan", "the hard moments."],
  torch1: ["Beat the craving", "when it hits."],
  torch2: ["Check in", "every day."],
}
/** A thumb must move this far sideways to count as a swipe. */
const SWIPE = 45

/**
 * THE FRONT PAGE: one screen that sells the quit tools with a short film
 * (his ask, 2026-12-26: "something that really sells it ... a really cool
 * animation"). The film is `src/home/frontFilm.ts`; the button is there from
 * the first second. Three small tabs show what is open and what is coming
 * (`frontPlaces.ts`): a tap or a swipe, and he runs over to that top. No
 * "10,000 days". Someone who asked for less motion gets the pictures at once.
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
  const [at, setAt] = useState(0)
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
  const both = scene === "lie" || scene === "climb" || scene.startsWith("torch")

  const go = (to: number) => {
    if (!PLACES[to] || (done && to === at)) return
    setAt(to)
    setBeat("top")
    film.current?.go(to)
  }
  const replay = () => {
    setAt(0)
    film.current?.replay()
  }
  const thumb = useRef<{ x: number; y: number } | null>(null)
  const swipe = (x: number, y: number) => {
    const from = thumb.current
    thumb.current = null
    if (!done || !from || Math.abs(x - from.x) < SWIPE || Math.abs(x - from.x) < Math.abs(y - from.y) * 1.5) return
    go(at + (x < from.x ? 1 : -1))
  }

  return (
    <PublicShell isLoggedIn={isLoggedIn} plain>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <noscript><style>{"[data-front-end]{opacity:1!important}[data-front-line]{display:none}"}</style></noscript>
      <main
        className="relative flex flex-1 touch-pan-y flex-col items-center px-4 pb-1 text-center sm:px-8"
        data-beat={beat ?? "start"}
        onTouchStart={(e) => { thumb.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => swipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}
      >
        <div className="relative w-full max-w-3xl flex-1 pt-1 sm:pt-6">
          <div data-front-end aria-live="polite" className={`transition-opacity duration-700 ${done ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            {PLACES.map((p, i) => i === at && (
              <div key={p.id} data-testid={`front-place-${p.id}`} className={i > 0 ? "animate-in fade-in slide-in-from-bottom-4 duration-500" : ""}>
                <h1 className={i === 0
                  ? "text-[min(14.4vw,3.75rem)] font-bold leading-none tracking-tighter text-foreground sm:text-8xl"
                  : "text-[min(10vw,2.5rem)] font-bold leading-[1.05] tracking-tighter text-foreground sm:text-7xl"}>
                  {p.title[0]} <span className="whitespace-nowrap text-primary">{p.title[1]}</span>
                </h1>
                <p className="mx-auto mt-2 max-w-sm text-balance text-base leading-snug text-foreground sm:mt-4 sm:max-w-xl sm:text-xl">{p.text}</p>
                <ul className="mx-auto mt-3 flex max-w-sm flex-wrap justify-center gap-1.5 sm:max-w-2xl sm:gap-2">
                  {p.tools.map((t) => (
                    <li key={t.name} className="rounded-full border border-foreground/25 bg-background/70 text-sm font-medium text-foreground sm:text-base">
                      {t.href
                        ? <SiteLink href={t.href} className="relative block px-3 py-1 underline underline-offset-4 after:absolute after:-inset-2">{t.name}</SiteLink>
                        : <span className="block px-3 py-1">{t.name}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {scene !== "top" && (
            <p key={scene} data-front-line aria-hidden="true" className="absolute inset-x-0 top-1 text-[min(9.8vw,2.25rem)] font-bold leading-tight tracking-tight text-foreground sm:top-6 sm:text-6xl">
              <span className="block animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-300">{LINES[scene][0]}</span>
              {beat !== null && beat !== "push" && LINES[scene][1] && <span style={{ animationDelay: beat === "slip" ? "0s" : both ? "0.1s" : "0.7s" }} className="block text-primary animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-300">{LINES[scene][1]}</span>}
            </p>
          )}
          {beat === "lie" && (
            <button type="button" onClick={() => film.current?.strike()} data-testid="front-break" className="absolute inset-x-0 bottom-0 top-28 flex items-end justify-center">
              <span className="mb-2 animate-pulse rounded-full bg-background/80 px-4 py-2 text-base font-semibold text-foreground">Tap to break it</span>
            </button>
          )}
          {done && (
            <button type="button" onClick={replay} aria-label="Play again" className="absolute bottom-0 right-0 flex size-11 items-center justify-center rounded-full bg-background/60 text-foreground">
              <RotateCcw className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div role="group" aria-label="What is open and what is coming" className="mt-3 grid w-full max-w-sm grid-cols-3 gap-1 rounded-xl border border-border bg-background/80 p-1">
          {PLACES.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => go(i)}
              aria-pressed={done && i === at}
              data-testid={`front-tab-${p.id}`}
              className={`flex min-h-12 flex-col items-center justify-center rounded-lg leading-tight transition-colors ${done && i === at ? "bg-foreground/15" : "hover:bg-foreground/10"}`}
            >
              <span className="text-base font-semibold text-foreground">{p.name}</span>
              <span className={`text-xs ${i === 0 ? "font-semibold text-primary" : "text-foreground/80"}`}>{p.when}</span>
            </button>
          ))}
        </div>
        <Button asChild size="lg" className="mt-2 h-14 w-full max-w-sm text-lg font-semibold sm:h-14 sm:text-lg" data-testid="front-start">
          <SiteLink href={ROUTES.quit}>{at === 0 ? "Start free" : "Start with quitting, free"}</SiteLink>
        </Button>
        <p className="mt-1 text-sm text-foreground">No account needed.</p>
      </main>
    </PublicShell>
  )
}
