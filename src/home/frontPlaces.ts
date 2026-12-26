/**
 * THE THREE TOPS OF THE FRONT PAGE: Quit (open), then Dating and Life (coming),
 * in the order they arrive (CLAUDE.md, "The Site, App, Product"). His ask,
 * 2026-12-26: "some overview of whats to come, the dating tools, the life
 * tools, and the quit tools already there", without taking much space.
 * `HomePage` writes the words, `frontFilm.ts` draws the place.
 */
import { ROUTES } from "@/src/shared/routes"

export interface PlaceTool { name: string; href?: string }
export interface Place {
  id: "quit" | "dating" | "life"
  name: string
  when: string
  /** The headline: a plain part and an orange part. */
  title: readonly [string, string]
  text: string
  tools: readonly PlaceTool[]
}

export const PLACES: readonly Place[] = [
  {
    id: "quit", name: "Quit", when: "Open now", title: ["Quit", "for good."],
    text: "Nicotine, alcohol, weed, porn, gambling, gaming or your phone.",
    tools: [{ name: "Break the lies" }, { name: "If-then plan" }, { name: "Craving help" }, { name: "Daily check-in" }],
  },
  {
    id: "dating", name: "Dating", when: "Coming next", title: ["Meet her", "for real."],
    text: "Practise at home, then walk up and say hi.",
    tools: [{ name: "Practice talks" }, { name: "Dating coach" }, { name: "Approach log" }, { name: "Inner game" }],
  },
  {
    id: "life", name: "Life", when: "Coming later", title: ["Build the life", "you want."],
    text: "Decide what you want, then live it one day at a time.",
    tools: [{ name: "Your life plan" }, { name: "Time Log: open", href: ROUTES.time }, { name: "Gym training" }, { name: "Energy check" }],
  },
]
