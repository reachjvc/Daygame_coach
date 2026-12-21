/**
 * THE IF-THEN PLAN ("things to do instead"), the logic: what moments it offers, what it offers to do there, what it keeps.
 *
 * The live tool is `public/quit-tool.html`. This file is plain logic with no page code, so the page bundles it
 * (`scripts/quit/inject-ifthen.mjs`) and the unit tests call the same functions. The screen itself is `page.js`.
 *
 * WHAT THE SCREEN IS
 * One risky moment at a time (tabs). Under "If <moment>, then I..." sit the things he picked to do instead, and a line
 * that says 2 to 5 of them is great. He picks from tiles: one for what helped him before (from Your story), for
 * smokers one with our lines for this exact moment, six kinds of things to do (`insteads.json`), and "Your own".
 * Every addiction gets moments, not only smokers.
 *
 * WHERE THE MOMENTS COME FROM (`momentsFor`)
 *   1. smokers: the moments he ticked on the screen before ("When do you use it?")
 *   2. what pulled him back, from Your story (`storyForPlan`, src/quit/story/core.ts): where he was, how he felt, what he told himself
 *   3. defaults for his addiction, only until there are 3
 *
 * WHAT IT KEEPS
 * In the page's main answers (`qf4`), next to the old one-pick-per-moment answers (`it`), which are left as they are:
 *
 *   it2 = { <addiction>: { picks: { <momentId>: string[] }, own: string[], old: string[] } }
 *
 * `picks` holds the words he chose, as text (at most 12 per moment). `own` holds what he typed (at most 30, 60 letters
 * each); a typed line is picked at once and stays on offer for his other moments. `old` notes which old answers were
 * carried over already. Nothing read back is trusted (`cleanPlan`).
 * The old answers (`it["m-<moment>"]` from the old plan screen, `it["s-<moment>"]` from the slip screen, smokers only)
 * are carried over once each, when the moment is shown (`seedFromOld`); a slip later adds its line the same way.
 */
import type { PlanItem, StoryForPlan } from "../story/core"
import { fmtDays } from "../story/core"
import insteads from "./insteads.json"

export const MAX_PICKS = 12
export const MAX_OWN = 30
export const MAX_TEXT = 60
/** the least moments the screen shows: defaults fill up to this */
export const MIN_MOMENTS = 3
/** at most this many moments come from his story (the ones that pulled him back most often) */
export const MAX_STORY_MOMENTS = 4
/** "having 2-5 alternatives is great" */
export const GOOD_MIN = 2
export const GOOD_MAX = 5

/* ---------- the things to do instead ---------- */

export const KINDS = ["move", "mouth", "hands", "mind", "people", "scene"] as const
export type KindId = (typeof KINDS)[number]

export interface Instead {
  /** the words */
  t: string
  /** how often the research named it (most-said first) */
  n: number
  /** the moments it fits (see TAG list below) */
  m: string[]
}
export interface Bunch {
  id: KindId
  name: string
  items: Instead[]
}

/**
 * The research, bunched into 6 kinds per addiction (move, eat or drink, hands, mind, people, something else): the items
 * that other people named most. Quit aids, other substances and apps for people quitting screens are left out. "other" is
 * a general set for someone quitting something not on the list. The moment tags used: craving, bored, stress, routine,
 * low, anxious, lonely, alone-home, hands, after-work, late-night, social, waking, sleep, angry, tired, after-food, celebrating.
 */
const DATA = insteads as unknown as Record<string, Bunch[]>

/** The kinds for an addiction ("other" when it is not on the list). */
export function bunchesFor(add: string): Bunch[] {
  return DATA[add] ?? DATA.other
}

/* ---------- risky moments ---------- */

export type MomentFrom = "chosen" | "story" | "default"

export interface Moment {
  /** the key his picks are kept under; the same moment has the same id whichever way it came */
  id: string
  /** the short name on the tab */
  tab: string
  /** "I'm stressed": the words after "If" */
  iff: string
  /** which moments of the research it matches, to put what fits first */
  tags: string[]
  from: MomentFrom
  /** the tries of his story (1 = the first) that were this moment; empty when it did not come from there */
  tries: number[]
}

interface Seed {
  tab: string
  iff: string
  tags: string[]
}

const SEEDS: Record<string, Seed> = {
  stress: { tab: "Stressed", iff: "I'm stressed", tags: ["stress", "anxious"] },
  bored: { tab: "Bored", iff: "I'm bored", tags: ["bored"] },
  lonely: { tab: "Lonely", iff: "I feel lonely", tags: ["lonely"] },
  low: { tab: "Feeling down", iff: "I feel down", tags: ["low", "anxious"] },
  "late-night": { tab: "Late at night", iff: "it's late at night", tags: ["late-night", "sleep"] },
  sleep: { tab: "Can't sleep", iff: "I can't sleep", tags: ["sleep", "late-night"] },
  waking: { tab: "Waking up", iff: "I've just woken up", tags: ["waking"] },
  "after-work": { tab: "After work", iff: "I get home from work", tags: ["after-work", "stress", "routine"] },
  "after-food": { tab: "After a meal", iff: "I've just eaten", tags: ["after-food", "routine"] },
  social: { tab: "With friends", iff: "I'm out with friends", tags: ["social"] },
  "alone-home": { tab: "Alone at home", iff: "I'm alone at home", tags: ["alone-home", "bored"] },
  celebrating: { tab: "Celebrating", iff: "I'm celebrating", tags: ["celebrating"] },
}

/** The moments each addiction starts with when nothing says otherwise. */
const DEFAULT_IDS: Record<string, string[]> = {
  nicotine: ["stress", "bored", "after-food"],
  weed: ["bored", "low", "sleep"],
  alcohol: ["after-work", "alone-home", "social"],
  porn: ["late-night", "bored", "stress"],
  phone: ["waking", "bored", "alone-home"],
  gambling: ["bored", "low", "celebrating"],
  gaming: ["bored", "low", "lonely"],
  other: ["stress", "bored", "lonely"],
}

const seedMoment = (id: string, from: MomentFrom): Moment => ({ id, ...SEEDS[id], tags: [...SEEDS[id].tags], from, tries: [] })

/** What the research's moment tags are for the smoker's own moments (the ones he ticks on the screen before). */
const NICOTINE_TAGS: Record<string, string[]> = {
  "after-food": ["after-food", "routine"],
  coffee: ["routine", "waking"],
  drinks: ["social"],
  "work-break": ["routine", "stress"],
  stress: ["stress", "anxious"],
  bored: ["bored"],
  "others-smoking": ["social"],
  "late-night": ["late-night", "alone-home"],
  waking: ["waking"],
  driving: ["routine", "hands"],
}

/** A moment the smoker ticked on the screen before, with the words the page has for it. */
export function chosenMoment(id: string, tab: string, iff: string): Moment {
  return { id, tab, iff, tags: NICOTINE_TAGS[id] ?? [], from: "chosen", tries: [] }
}

/* the moments of his story: a tapped line of Your story is a moment with short words and the research tags that fit it */
interface StoryMoment {
  key: string
  tab: string
  tags: string[]
}
const STORY_MOMENTS: Record<string, StoryMoment> = {
  "where:alone": { key: "alone-home", tab: "Home alone", tags: ["alone-home", "bored"] },
  "where:night": { key: "social", tab: "Night out", tags: ["social", "late-night"] },
  "where:friends": { key: "social", tab: "Friends using", tags: ["social"] },
  "where:offered": { key: "social", tab: "Offered some", tags: ["social", "craving"] },
  "where:drink": { key: "drinks", tab: "After a drink", tags: ["social"] },
  "where:work": { key: "after-work", tab: "After work", tags: ["after-work", "stress", "routine"] },
  "where:late": { key: "late-night", tab: "Late at night", tags: ["late-night", "sleep"] },
  "where:trip": { key: "away", tab: "Away from home", tags: ["routine"] },
  "where:payday": { key: "payday", tab: "Payday", tags: ["celebrating"] },
  "where:fight": { key: "fight", tab: "After a fight", tags: ["angry", "stress"] },
  "where:near": { key: "near", tab: "It's right there", tags: ["craving"] },
  "where:cue": { key: "cue", tab: "Set off by a cue", tags: ["craving"] },
  "where:winloss": { key: "winloss", tab: "After a win or loss", tags: ["celebrating", "stress"] },
  "feel:stressed": { key: "stress", tab: "Stressed", tags: ["stress", "anxious"] },
  "feel:low": { key: "low", tab: "Low or anxious", tags: ["low", "anxious"] },
  "feel:bored": { key: "bored", tab: "Bored", tags: ["bored"] },
  "feel:lonely": { key: "lonely", tab: "Lonely", tags: ["lonely"] },
  "feel:angry": { key: "angry", tab: "Angry", tags: ["angry", "stress"] },
  "feel:tired": { key: "tired", tab: "Tired or hungry", tags: ["tired", "routine"] },
  "feel:good": { key: "celebrating", tab: "Good mood", tags: ["celebrating"] },
  "feel:craving": { key: "craving", tab: "A strong craving", tags: ["craving"] },
  "think:one": { key: "t-one", tab: "\u201cJust one\u201d", tags: ["craving"] },
  "think:deserve": { key: "t-deserve", tab: "\u201cI deserve it\u201d", tags: ["celebrating", "stress"] },
  "think:blown": { key: "t-blown", tab: "\u201cBlown it anyway\u201d", tags: ["craving", "low"] },
  "think:notbad": { key: "t-notbad", tab: "\u201cNot that bad\u201d", tags: ["craving"] },
  "think:monday": { key: "t-monday", tab: "\u201cStart Monday\u201d", tags: ["craving"] },
  "think:noone": { key: "t-noone", tab: "\u201cNobody will know\u201d", tags: ["alone-home", "craving"] },
  "think:control": { key: "t-control", tab: "\u201cI've got this\u201d", tags: ["craving"] },
}

/** Used when a tapped line has no tags of its own: the plan's suggestion list the story names for it. */
const POOL_TAGS: Record<string, string[]> = {
  bored: ["bored"],
  social: ["social"],
  relax: ["stress", "routine", "craving"],
  cope: ["stress", "low", "anxious", "lonely"],
  reward: ["celebrating"],
  sleep: ["sleep", "late-night"],
  enjoy: ["celebrating", "social"],
}

/** The "If ..." words for a line he typed himself: "I was ..." becomes "I'm ...", "I felt ..." "I feel ...". */
const OWN_IFF = { where: (t: string) => `I'm ${t}`, feel: (t: string) => `I feel ${t}`, think: (t: string) => `I tell myself ${t}` }

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
/** A short key for a line he typed: its letters and digits, plus a small number made from every letter, so two lines never share one. */
function slug(t: string): string {
  let h = 0
  for (const c of t.toLowerCase()) h = (h * 31 + (c.codePointAt(0) ?? 0)) % 1679616 // 36^4
  const words = t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 18)
  return `${words ? `${words}-` : ""}${h.toString(36)}`
}
const cut = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}\u2026`)

function storyMoment(list: "where" | "feel" | "think", it: PlanItem): Moment | null {
  const known = it.id ? STORY_MOMENTS[`${list}:${it.id}`] : undefined
  if (known) {
    const iff = it.iff ?? OWN_IFF[list](it.text)
    return { id: known.key, tab: known.tab, iff, tags: known.tags, from: "story", tries: it.tries }
  }
  const text = it.text.trim()
  if (!text) return null
  const tags = it.pool ? (POOL_TAGS[it.pool] ?? []) : []
  const iff = it.iff ?? OWN_IFF[list](text)
  return { id: `s-${list}-${it.id ?? slug(text)}`, tab: capital(cut(text, 22)), iff, tags, from: "story", tries: it.tries }
}

/** What pulled him back, as moments, the one that came up in most tries first. Several lines that mean one moment are one moment. */
export function storyMoments(fp: StoryForPlan | null): Moment[] {
  if (!fp) return []
  const rows: Moment[] = []
  for (const list of ["where", "feel", "think"] as const) {
    for (const it of fp[list]) {
      const m = storyMoment(list, it)
      if (!m) continue
      const same = rows.find((r) => r.id === m.id)
      if (same) same.tries = [...new Set([...same.tries, ...m.tries])].sort((a, b) => a - b)
      else rows.push(m)
    }
  }
  return rows.sort((a, b) => b.tries.length - a.tries.length)
}

/** The moments the screen shows, as tabs: his own picks first, then what pulled him back, then defaults up to the least. */
export function momentsFor(add: string, chosen: Moment[], fp: StoryForPlan | null): Moment[] {
  const out: Moment[] = []
  const put = (m: Moment) => {
    const at = out.find((x) => x.id === m.id)
    if (!at) out.push(m)
    else if (m.tries.length) at.tries = [...new Set([...at.tries, ...m.tries])].sort((a, b) => a - b)
  }
  chosen.forEach(put)
  // the moments of his story that no tab has yet are added, at most MAX_STORY_MOMENTS of them
  const room = storyMoments(fp)
  let added = 0
  for (const m of room) {
    const known = out.some((x) => x.id === m.id)
    if (!known && added >= MAX_STORY_MOMENTS) continue
    if (!known) added++
    put(m)
  }
  for (const id of DEFAULT_IDS[add] ?? DEFAULT_IDS.other) {
    if (out.length >= MIN_MOMENTS) break
    if (!out.some((x) => x.id === id)) out.push(seedMoment(id, "default"))
  }
  return out
}

/** "Pulled you back in 2 of your 3 tries" for a moment from his story; "" for any other. */
export function pulledLine(m: Moment, triesTold: number): string {
  if (!m.tries.length || triesTold < 1) return ""
  if (triesTold === 1) return "This pulled you back in your try."
  const n = Math.min(m.tries.length, triesTold)
  return n === triesTold ? `This pulled you back in all ${triesTold} of your tries.` : `This pulled you back in ${n} of your ${triesTold} tries.`
}

/* ---------- what the screen offers to do ---------- */

export type TileId = "helped" | "fit" | KindId | "own"

export interface Tile {
  id: TileId
  name: string
  items: string[]
}

/** Things that helped him before, ready to tap: the plan words of what he tapped, and his own words. Most repeated first. */
export function helpedItems(fp: StoryForPlan | null): string[] {
  const out: string[] = []
  for (const it of fp?.helped ?? []) {
    const raw = it.own ? it.text : (it.then ?? "")
    const text = cleanText(capital(raw.replace(/[.\s]+$/, "")), 80)
    if (text && !out.some((x) => x.toLowerCase() === text.toLowerCase())) out.push(text)
  }
  return out
}

/** The tiles for one moment, in order: helped you before, lines for this moment (smokers), the kinds, his own. */
export function tilesFor(o: { add: string; moment: Moment | null; helped: string[]; fit: string[]; own: string[]; noSmoke: boolean }): Tile[] {
  const tags = o.moment?.tags ?? []
  const hits = (x: Instead) => x.m.filter((t) => tags.includes(t)).length
  const keep = (t: string) => !(o.noSmoke && /smok|cigar/i.test(t))
  const kinds: Tile[] = bunchesFor(o.add)
    .map((g) => ({
      id: g.id,
      name: g.name,
      items: g.items
        .filter((x) => keep(x.t))
        .sort((a, b) => hits(b) - hits(a) || b.n - a.n)
        .slice(0, 8)
        .map((x) => cleanText(x.t, 80)),
    }))
    .filter((g) => g.items.length >= 3)
  const tiles: Tile[] = []
  if (o.helped.length) tiles.push({ id: "helped", name: "Helped you before", items: o.helped })
  const fit = o.fit.map((t) => cleanText(t.replace(/\.$/, ""), 80)).filter(keep)
  if (fit.length) tiles.push({ id: "fit", name: "For this moment", items: fit })
  return [...tiles, ...kinds, { id: "own", name: "Your own", items: o.own }]
}

/* ---------- what it keeps ---------- */

export interface PlanBox {
  picks: Record<string, string[]>
  own: string[]
  /** the old answers already carried over, each as "<key>|<text>" */
  old: string[]
}

/** One line of text as it is kept: single spaces, no control letters, at most `max` letters. */
export function cleanText(x: unknown, max: number = MAX_TEXT): string {
  if (typeof x !== "string") return ""
  const noControls = Array.from(x)
    .map((c) => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 ? " " : c))
    .join("")
    .replace(/\s+/g, " ")
  return noControls.trim().slice(0, max).trim()
}

function lines(x: unknown, max: number, maxEach: number): string[] {
  if (!Array.isArray(x)) return []
  const out: string[] = []
  for (const v of x) {
    const t = cleanText(v, maxEach)
    if (t && out.length < max && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t)
  }
  return out
}

/** What is kept for one addiction, checked line by line; anything unreadable is empty. This never throws. */
export function cleanPlan(x: unknown): PlanBox {
  const box: PlanBox = { picks: {}, own: [], old: [] }
  if (typeof x !== "object" || x === null || Array.isArray(x)) return box
  const r = x as Record<string, unknown>
  box.own = lines(r.own, MAX_OWN, MAX_TEXT)
  box.old = lines(r.old, 40, 100)
  const p = r.picks
  if (typeof p === "object" && p !== null && !Array.isArray(p)) {
    for (const id of Object.keys(p).slice(0, 40)) {
      if (id !== "__proto__" && /^[A-Za-z0-9_-]{1,40}$/.test(id)) box.picks[id] = lines((p as Record<string, unknown>)[id], MAX_PICKS, 80)
    }
  }
  return box
}

/**
 * The one pick per moment the old screens kept (`it["m-<moment>"]`, and `it["s-<moment>"]` from the slip screen) becomes
 * a pick of the new one, once each. Smokers only: only they had those moments.
 */
export function seedFromOld(box: PlanBox, add: string, momentId: string, old: unknown): void {
  if (add !== "nicotine") return
  const it = typeof old === "object" && old !== null ? (old as Record<string, unknown>) : {}
  for (const key of [`m-${momentId}`, `s-${momentId}`]) {
    const text = cleanText(it[key], 80)
    const mark = `${key}|${text}`
    if (!text || box.old.includes(mark)) continue
    box.old.push(mark)
    if (box.old.length > 40) box.old.shift()
    const list = (box.picks[momentId] = box.picks[momentId] ?? [])
    if (!list.some((x) => x.toLowerCase() === text.toLowerCase()) && list.length < MAX_PICKS) list.push(text)
  }
}

export const picksOf = (box: PlanBox, momentId: string): string[] => box.picks[momentId] ?? []

/** Pick it, or take it off. A new pick goes first. Returns false when he already has the most. */
export function togglePick(box: PlanBox, momentId: string, text: string): boolean {
  const t = cleanText(text, 80)
  if (!t) return false
  const list = (box.picks[momentId] = box.picks[momentId] ?? [])
  const at = list.findIndex((x) => x.toLowerCase() === t.toLowerCase())
  if (at >= 0) {
    list.splice(at, 1)
    return true
  }
  if (list.length >= MAX_PICKS) return false
  list.unshift(t)
  return true
}

/** He typed his own: it is kept for every moment, and picked for this one. Returns the text kept, or "" when it was empty or there are too many. */
export function addOwn(box: PlanBox, momentId: string, typed: string): string {
  const t = cleanText(typed)
  if (!t) return ""
  const same = box.own.find((x) => x.toLowerCase() === t.toLowerCase())
  if (!same && box.own.length >= MAX_OWN) return ""
  const kept = same ?? t
  if (!same) box.own.push(kept)
  const list = (box.picks[momentId] = box.picks[momentId] ?? [])
  if (!list.some((x) => x.toLowerCase() === kept.toLowerCase()) && list.length < MAX_PICKS) list.unshift(kept)
  return kept
}

/** Delete one of his own lines everywhere. */
export function removeOwn(box: PlanBox, text: string): void {
  const same = (x: string) => x.toLowerCase() === text.toLowerCase()
  box.own = box.own.filter((x) => !same(x))
  for (const id of Object.keys(box.picks)) box.picks[id] = box.picks[id].filter((x) => !same(x))
}

/** The line under the picks. 2 to 5 is the sweet spot; more is allowed but said to be harder to remember. */
export function meter(n: number): { text: string; good: boolean } {
  if (n > GOOD_MAX) return { text: "2-5 is easier to remember when it counts.", good: false }
  return { text: n >= GOOD_MIN ? "Having 2-5 alternatives is great. \u2713" : "Having 2-5 alternatives is great.", good: n >= GOOD_MIN }
}

/* ---------- his story, in one glance ---------- */

export interface StoryGlance {
  tries: number
  /** "2 weeks", "" when he gave no lengths */
  longest: string
  /** what helped him, in his words (short), most repeated first */
  helped: string[]
  /** what pulled him back, short, most repeated first */
  back: string[]
}

/** The story in a few short words, for the strip on top of the screen; null when he told no try. */
export function storyGlance(fp: StoryForPlan | null): StoryGlance | null {
  if (!fp || fp.tries < 1) return null
  const helped = fp.helped.map((h) => cleanText(h.text, 60)).filter(Boolean)
  const back = storyMoments(fp).map((m) => m.tab)
  return { tries: fp.tries, longest: fmtDays(fp.longestDays), helped, back }
}
