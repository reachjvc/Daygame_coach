import { ROLE_MODEL_CATEGORY_MAP, type RoleModelCategoryId } from "./categories"
import { PEOPLE } from "./data/index.generated"
import type { RoleModelPerson } from "./types"
import { type GalleryCardData, type RoleModelCardData, yearsLabel } from "./format"
import { canonicalValueWord } from "./valueWords"
import { VALUE_COLOR } from "@/src/goals/data/northStar"

export { filterCards, initialsOf, searchTextOf, possessiveOf, type RoleModelCardData, yearsLabel } from "./format"

/**
 * Reads of the catalogue. The files are bundled at build time (D1), so nothing
 * here touches the database or the file system.
 *
 * Only `validated` people are ever shown. `flagged` people wait for the owner's
 * mark (O4), `draft` people for their checks, and `excluded` and
 * `proposed-remove` never show.
 */
export function shownPeople(all: readonly RoleModelPerson[] = PEOPLE): RoleModelPerson[] {
  return all.filter((p) => p.review.status === "validated").sort((a, b) => a.name.localeCompare(b.name))
}

export function shownPerson(id: string, all: readonly RoleModelPerson[] = PEOPLE): RoleModelPerson | null {
  return shownPeople(all).find((p) => p.id === id) ?? null
}

/** The list's own spelling of each value, so "courage" in a file reads "Courage" on the page. */
export function valueWordsOf(p: RoleModelPerson): string[] {
  return p.values.map((v) => canonicalValueWord(v.word) ?? v.word)
}

export function cardOf(p: RoleModelPerson): RoleModelCardData {
  const cat = ROLE_MODEL_CATEGORY_MAP.get(p.category as RoleModelCategoryId)
  const words = valueWordsOf(p)
  return {
    id: p.id,
    name: p.name,
    years: yearsLabel(p),
    tagline: p.tagline,
    category: p.category as RoleModelCategoryId,
    categoryLabel: cat?.label ?? p.category,
    color: cat?.color ?? "#555555",
    values: words.slice(0, 3),
    valueColors: words.slice(0, 3).map((w) => VALUE_COLOR.get(w.toLowerCase()) ?? "#94a3b8"),
    moreWords: words.slice(3),
  }
}

/**
 * What the gallery page sends the browser: cards without the fields it can work out (`GalleryCardData`), and the one
 * list of value word to colour the cards' words need. Size matters here: the phone's first screen is held under 300 KB.
 */
export function galleryOf(cards: readonly RoleModelCardData[]): { cards: GalleryCardData[]; valueColors: Record<string, string> } {
  const valueColors: Record<string, string> = {}
  const slim = cards.map((c) => {
    c.values.forEach((w, i) => {
      valueColors[w] = c.valueColors[i]
    })
    const { id, name, years, tagline, category, values, moreWords } = c
    return { id, name, years, tagline, category, values, moreWords }
  })
  return { cards: slim, valueColors }
}

/** One person offered in a life area: who, where he started, and his profile. */
export interface AreaPerson {
  id: string
  name: string
  years: string
  color: string
  startedFrom: string
  inCouncil: boolean
}

/**
 * "People who lived this at a 10" (Plans/role-models.md, Phase 9): up to
 * `limit` shown people whose areas include `areaId`. Your council first, then
 * people from categories that serve the area, then the rest; within each, by
 * name. Only validated people ever appear (`shownPeople`).
 */
export function peopleForArea(
  areaId: string,
  councilIds: readonly string[],
  limit = 3,
  all: readonly RoleModelPerson[] = PEOPLE,
): AreaPerson[] {
  const council = new Set(councilIds)
  const rank = (p: RoleModelPerson) => {
    if (council.has(p.id)) return 0
    const cat = ROLE_MODEL_CATEGORY_MAP.get(p.category as RoleModelCategoryId)
    return cat?.areaIds.includes(areaId) ? 1 : 2
  }
  return shownPeople(all)
    .filter((p) => p.areaIds.includes(areaId))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map((p) => {
      const card = cardOf(p)
      return { id: p.id, name: p.name, years: card.years, color: card.color, startedFrom: p.startedFrom, inCouncil: council.has(p.id) }
    })
}
