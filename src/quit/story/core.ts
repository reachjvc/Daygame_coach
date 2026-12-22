/**
 * YOUR STORY (the past-attempts part of "Tools for quitting"): what it saves, and how to read it.
 *
 * The live tool is `public/quit-tool.html`. This file is the one place that says what its Your story part keeps.
 * It is plain logic with no page code, so the page bundles it (`scripts/quit/inject-story.mjs`) and the code that
 * reads a story later (the If-then plan) imports the same functions.
 *
 * WHAT IS SAVED
 * The page keeps each part of its answers in its own browser value whose name starts with `qf` (`qf4` holds the main
 * answers). `public/quit-save.js` sends every such value to the server as it is, once the person has said yes on an
 * account. The story has a value of its own, `qfstory`, a JSON text, so a restart of the run never touches it:
 *
 *   qfstory = { v: 1, stories: { weed: Story, nicotine: Story, ... } }
 *
 * One story for each kind of user (the addiction picked on the first screen: "nicotine", "weed", "alcohol", "porn",
 * "gaming", "phone", "gambling", "other"), so a person can go through his weed story and his vaping story.
 *
 *   Story = {
 *     v: 1,
 *     tried: "no" | "once" | "2-5" | "5-10" | "10+" | null,   // "Have you tried to stop before?"; "no" = first time
 *     triedN: number | null,   // the exact number he typed under the tiles (0 to 999); it always fits `tried`
 *     first: number | null,    // age when he started (5 to 99)
 *     habit: number | null,    // age when it became a habit
 *     now: number | null,      // age now
 *     tries: Try[],            // at most 30, in the order added
 *   }
 *   Try = {
 *     age: number | null,      // his age then (5 to 99)
 *     days: number | null,     // how long it lasted, in whole days (1 to 18250)
 *     made: string,            // "What made you able to stop?" in his own words (at most 240 characters)
 *     madeIds: string[],       // ids tapped from options.json "made" (what he did, or what he felt)
 *     where: Blank,            // "I was ..."       where he was when he started again
 *     feel: Blank,             // "I felt ..."      how he felt
 *     think: Blank,            // "I told myself ..." what he told himself
 *   }
 *   Blank = { ids: string[], own: string }   // ids from options.json, and his own words (at most 80 characters)
 *
 * Every id names a row of `options.json` (`made`, `where`, `feel`, `think`). Text he typed is kept as typed.
 * The previous past-attempts part kept its answers in `qf4` (`story`, `tl`, `tries`, `tried`). They are left as they are.
 * Only its "tried" answer is carried over, once, into the first story made.
 *
 * HOW THE NEXT STEP READS IT
 *   readStory(answers, "weed")      answers = the raw answers the server holds ({ qfstory: "<json>", ... }); a Story, never throws
 *   storyForPlan(story)             what the If-then plan reads: what helped, and what pulled him back, ready to use
 *   (in the page: `QuitStory.forPlan(S.stories[S.add])`)
 */
import options from "./options.json"

export const STORY_VERSION = 1
export const MAX_TRIES = 30
export const MAX_MADE = 240
export const MAX_BLANK_OWN = 80
export const MAX_LIST = 12
export const MIN_AGE = 5
export const MAX_AGE = 99
export const MAX_DAYS = 18250

export const TRIED = ["no", "once", "2-5", "5-10", "10+"] as const
export type Tried = (typeof TRIED)[number]
export const MAX_TRIED_N = 999

export type ListName = "made" | "where" | "feel" | "think" | "after"
export type BlankName = "where" | "feel" | "think" | "after"
/* the gaps of "What pulled you back?" (22 Dec): the moment, what he told himself, what happened next. "feel" is still read
   from older stories and shown with the moment. */
export const BLANKS: readonly BlankName[] = ["where", "think", "after"]
const ALL_BLANKS: readonly BlankName[] = ["where", "feel", "think", "after"]

export interface Blank {
  ids: string[]
  own: string
}

export interface StoryTry {
  age: number | null
  days: number | null
  made: string
  madeIds: string[]
  where: Blank
  feel: Blank
  think: Blank
  after: Blank
}

export interface Story {
  v: 1
  tried: Tried | null
  triedN: number | null
  first: number | null
  habit: number | null
  now: number | null
  tries: StoryTry[]
}

export type Stories = Record<string, Story>

/** A row of options.json. `fits` is "all" or the addictions it is shown to. */
export interface Option {
  id: string
  label: string
  fits: "all" | string[]
  /** made: what to do in the plan ("" when there is none) */
  then?: string
  /** where, feel, think: the plan's "if" words */
  iff?: string
  /** where, feel, think: which suggestion list of the plan fits it */
  pool?: string
  /** where: the danger's short name in a lesson ("Parties") */
  short?: string
}

const OPTIONS = options as unknown as Record<ListName, Option[]>

export const emptyBlank = (): Blank => ({ ids: [], own: "" })

export function emptyTry(): StoryTry {
  return { age: null, days: null, made: "", madeIds: [], where: emptyBlank(), feel: emptyBlank(), think: emptyBlank(), after: emptyBlank() }
}

export function emptyStory(): Story {
  return { v: STORY_VERSION, tried: null, triedN: null, first: null, habit: null, now: null, tries: [] }
}

/* ---------- reading what is saved (nothing from storage is trusted) ---------- */

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x)

function intIn(x: unknown, min: number, max: number): number | null {
  return typeof x === "number" && Number.isInteger(x) && x >= min && x <= max ? x : null
}

function text(x: unknown, max: number): string {
  return typeof x === "string" ? x.slice(0, max) : ""
}

function idList(x: unknown): string[] {
  if (!Array.isArray(x)) return []
  const out: string[] = []
  for (const v of x) if (typeof v === "string" && v.length > 0 && v.length <= 40 && !out.includes(v) && out.length < MAX_LIST) out.push(v)
  return out
}

function parseBlank(x: unknown): Blank {
  return isObj(x) ? { ids: idList(x.ids), own: text(x.own, MAX_BLANK_OWN) } : emptyBlank()
}

function parseTry(x: unknown): StoryTry {
  if (!isObj(x)) return emptyTry()
  return {
    age: intIn(x.age, MIN_AGE, MAX_AGE),
    days: intIn(x.days, 1, MAX_DAYS),
    made: text(x.made, MAX_MADE),
    madeIds: idList(x.madeIds),
    where: parseBlank(x.where),
    feel: parseBlank(x.feel),
    think: parseBlank(x.think),
    after: parseBlank(x.after),
  }
}

/** One saved story, checked field by field. Anything unreadable becomes empty; this never throws. */
export function parseStory(x: unknown): Story {
  if (!isObj(x)) return emptyStory()
  const tried = typeof x.tried === "string" && (TRIED as readonly string[]).includes(x.tried) ? (x.tried as Tried) : null
  const tries = Array.isArray(x.tries) ? x.tries.slice(0, MAX_TRIES).map(parseTry) : []
  const n = intIn(x.triedN, 0, MAX_TRIED_N)
  return {
    v: STORY_VERSION,
    tried,
    /* a number that does not fit the tile he picked is dropped, so the two never disagree */
    triedN: n != null && tried === triedTile(n) ? n : null,
    first: intIn(x.first, MIN_AGE, MAX_AGE),
    habit: intIn(x.habit, MIN_AGE, MAX_AGE),
    now: intIn(x.now, MIN_AGE, MAX_AGE),
    tries,
  }
}

/** The kinds of user are the addiction ids of the page: a short lowercase word. */
export const isUserType = (k: unknown): k is string => typeof k === "string" && /^[a-z]{2,12}$/.test(k)

/** All saved stories (`qfstory.stories`), one per kind of user. At most 12 kinds are kept. */
export function parseStories(x: unknown): Stories {
  const out: Stories = {}
  if (!isObj(x)) return out
  for (const k of Object.keys(x)) {
    if (isUserType(k) && Object.keys(out).length < 12) out[k] = parseStory(x[k])
  }
  return out
}

/** The browser value the stories are kept in. */
export const STORY_KEY = "qfstory"

/** The stories in the text of the `qfstory` value. Empty when there is none or it cannot be read. */
export function parseStoryText(raw: string | null | undefined): Stories {
  if (typeof raw !== "string") return {}
  try {
    const all: unknown = JSON.parse(raw)
    return isObj(all) ? parseStories(all.stories) : {}
  } catch {
    return {}
  }
}

/** The text to keep in `qfstory`. */
export function storyText(stories: Stories): string {
  return JSON.stringify({ v: STORY_VERSION, stories: parseStories(stories) })
}

/** The stories inside the raw answers the server holds. Empty when there are none. */
export function readStories(answers: Record<string, string> | null | undefined): Stories {
  return parseStoryText(answers?.[STORY_KEY])
}

/** One person's story for a kind of user, from the raw answers. An empty story when there is none. */
export function readStory(answers: Record<string, string> | null | undefined, userType: string): Story {
  return readStories(answers)[userType] ?? emptyStory()
}

/* ---------- the lists he taps from ---------- */

/** The rows of a list that fit this addiction, in file order. */
export function optionsFor(list: ListName, add: string): Option[] {
  return OPTIONS[list].filter((o) => o.fits === "all" || o.fits.includes(add))
}

export const labelOf = (list: ListName, id: string): string => OPTIONS[list].find((o) => o.id === id)?.label ?? id
const optionOf = (list: ListName, id: string): Option | null => OPTIONS[list].find((o) => o.id === id) ?? null

/* ---------- words and numbers ---------- */

/** The five buttons under "How long did it last?". */
export const PRESETS = [
  { days: 1, n: "1", w: "day" },
  { days: 7, n: "1", w: "week" },
  { days: 30, n: "1", w: "month" },
  { days: 90, n: "3", w: "months" },
  { days: 365, n: "1", w: "year" },
] as const

/** "1 day", "9 days", "1 week", "3 weeks", "1 month", "3 months", "1 year", "1.5 years". */
export function fmtDays(days: number | null): string {
  if (days === null) return ""
  const d = Math.round(days)
  if (d < 7) return `${d} ${d === 1 ? "day" : "days"}`
  if (d < 28) return d % 7 === 0 ? `${d / 7} ${d === 7 ? "week" : "weeks"}` : `${d} days`
  if (d < 365) {
    const months = d / 30
    const r = Math.round(months)
    return Math.abs(months - r) < 0.07 ? `${r} ${r === 1 ? "month" : "months"}` : `${d} days`
  }
  const years = d / 365
  const r = Math.round(years)
  return Math.abs(years - r) < 0.05 ? `${r} ${r === 1 ? "year" : "years"}` : `${Math.round(years * 10) / 10} years`
}

export type TypedDays = { kind: "empty" } | { kind: "bad" } | { kind: "ok"; days: number }

/** What was typed in the days box: blank is empty; whole days from 1 to 18250 are fine; anything else is bad. */
/** Age typed in a box: whole digits only, 5 to 99, otherwise null (so "19abc" and "12.7" are refused, not guessed). */
export function parseAge(input: string): number | null {
  const t = input.trim()
  if (!/^\d{1,2}$/.test(t)) return null
  const n = Number(t)
  return n >= MIN_AGE && n <= MAX_AGE ? n : null
}

/** How many times he typed under the tiles: whole digits only, 0 to 999, otherwise null. */
export function parseTriedN(input: string): number | null {
  const t = input.trim()
  if (!/^\d{1,3}$/.test(t)) return null
  return Number(t)
}

/** The tile a typed number belongs to: 0 "no", 1 "once", 2-5 "2-5", 6-10 "5-10", 11 and up "10+". */
export function triedTile(n: number): Tried {
  if (n <= 0) return "no"
  if (n === 1) return "once"
  if (n <= 5) return "2-5"
  if (n <= 10) return "5-10"
  return "10+"
}

export function parseDays(input: string): TypedDays {
  const t = input.trim()
  if (t === "") return { kind: "empty" }
  if (!/^\d{1,5}$/.test(t)) return { kind: "bad" }
  const n = Number(t)
  return n >= 1 && n <= MAX_DAYS ? { kind: "ok", days: n } : { kind: "bad" }
}

/** True when the three ages he gave can all be true: started, then a habit, then now. */
export function agesFit(s: Pick<Story, "first" | "habit" | "now">): boolean {
  const { first, habit, now } = s
  if (first !== null && now !== null && first > now) return false
  if (first !== null && habit !== null && habit < first) return false
  if (habit !== null && now !== null && habit > now) return false
  return true
}

/** True when a try's age can be true: not before he started, not after now (an unknown age fits anything). */
export function tryAgeFits(s: Pick<Story, "first" | "now">, age: number | null): boolean {
  if (age === null) return true
  if (s.first !== null && age < s.first) return false
  if (s.now !== null && age > s.now) return false
  return true
}

/** True when he gave anything for this try. */
export function isFilled(t: StoryTry): boolean {
  return (
    t.age !== null ||
    t.days !== null ||
    t.made.trim() !== "" ||
    t.madeIds.length > 0 ||
    ALL_BLANKS.some((k) => t[k].ids.length > 0 || t[k].own.trim() !== "")
  )
}

/** True when he told more than when and how long: what made it work, or what pulled him back. */
export function isFilledDetails(t: StoryTry): boolean {
  return t.made.trim() !== "" || t.madeIds.length > 0 || ALL_BLANKS.some((k) => t[k].ids.length > 0 || t[k].own.trim() !== "")
}

/** "At 19 · 1 week", or "Try 2 · 1 week" when no age was given. */
export function tryTag(t: StoryTry, index: number): string {
  return [t.age !== null ? `At ${t.age}` : `Try ${index + 1}`, fmtDays(t.days)].filter(Boolean).join(" · ")
}

/** The words of one blank in the sentence: what he typed, then what he tapped (each tapped line starts in lowercase, except "I ..."). */
const lower = (p: string) => (/^I\b/.test(p) || /^[A-Z]{2,}\b/.test(p) ? p : p.charAt(0).toLowerCase() + p.slice(1))

/* the words each gap already says, so typing them again does not double them ("I was I was at a party") */
const LEADS: Record<BlankName, RegExp> = {
  where: /^(and\s+)?i\s+was\s+/i,
  feel: /^(and\s+)?i\s+(felt|was\s+feeling)\s+/i,
  think: /^(and\s+)?i\s+(told|said\s+to)\s+myself[,:]?\s*(that\s+)?/i,
  after: /^(and\s+)?then[,:]?\s+/i,
}
const QUOTES = /^["'\u201c\u201d\u2018\u2019]+|["'\u201c\u201d\u2018\u2019]+$/g

/**
 * His own words, made to fit their gap in "I was ___. I told myself “___”. Then ___." (his doubt, 22 Dec: "Dunno if
 * everything they could write would always make sense"): the gap's own lead words, wrapping quotes and the closing
 * full stop come off, a lone "i" becomes "I", a bare place gets its "at", and the first letter is small unless it starts
 * "I" or a short form ("ADHD").
 */
export function fitOwn(list: BlankName, own: string): string {
  let x = own.replace(/\s+/g, " ").trim().replace(QUOTES, "").trim()
  x = x.replace(LEADS[list], "").replace(QUOTES, "").trim()
  x = x.replace(/[\s.,;:]+$/, "").replace(/\bi\b/g, "I")
  /* a place typed bare reads "I was at a wedding", not "I was a wedding" */
  x = lower(x)
  return list === "where" && /^(a|an|the)\s/.test(x) ? "at " + x : x
}

export function blankWords(list: BlankName, b: Blank): string {
  /* "Didn't think, just did it" is not something he told himself: trySentence says it on its own */
  const ids = list === "think" ? b.ids.filter((id) => id !== "none") : b.ids
  return [fitOwn(list, b.own), ...ids.map((id) => lower(labelOf(list, id)))].filter(Boolean).join(", ")
}

/* ---------- what he can learn, and what the plan reads ---------- */

/** One thing he named. `tries` are the 0-based places of the tries that named it. */
export interface Line {
  id: string | null
  text: string
  own: boolean
  tries: number[]
}

export interface Learned {
  worked: Line[]
  where: Line[]
  feel: Line[]
  think: Line[]
  after: Line[]
}

function add(list: Line[], key: string, line: Omit<Line, "tries">, tryIndex: number) {
  let row = list.find((r) => (r.id ?? `own:${r.text.toLowerCase()}`) === key)
  if (!row) {
    row = { ...line, tries: [] }
    list.push(row)
  }
  if (!row.tries.includes(tryIndex)) row.tries.push(tryIndex)
}

const byCount = (a: Line, b: Line) => b.tries.length - a.tries.length

/** Everything he named across his tries, grouped, the most repeated first (ties keep the order added). */
export function learned(s: Story): Learned {
  const out: Learned = { worked: [], where: [], feel: [], think: [], after: [] }
  s.tries.forEach((t, i) => {
    if (t.made.trim()) add(out.worked, `own:${t.made.trim().toLowerCase()}`, { id: null, text: t.made.trim(), own: true }, i)
    t.madeIds.forEach((id) => add(out.worked, id, { id, text: labelOf("made", id), own: false }, i))
    ALL_BLANKS.forEach((k) => {
      if (t[k].own.trim()) add(out[k], `own:${t[k].own.trim().toLowerCase()}`, { id: null, text: t[k].own.trim(), own: true }, i)
      t[k].ids.filter((id) => !(k === "think" && id === "none")).forEach((id) => add(out[k], id, { id, text: labelOf(k, id), own: false }, i))
    })
  })
  for (const k of ["worked", ...ALL_BLANKS] as const) out[k].sort(byCount)
  return out
}

/** One try as the "learn" screen shows it (22 Dec): its takeaway first, then what helped and how it ended. */
export interface TryLesson {
  /** 0-based place of the try */
  index: number
  /** "Try 1 · At 19 · 1 week" */
  tag: string
  worked: string[]
  back: string[]
  /** the takeaway: the moment's short names and what he told himself ("Parties", "\u201cjust one\u201d"); empty when he gave neither */
  danger: string[]
  /** how it ended, as one sentence: "I was at a party. I told myself \u201cjust one\u201d. Then one turned into the whole night." */
  sentence: string
}

const shortOf = (id: string): string => optionOf("where", id)?.short ?? labelOf("where", id)
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

/** The takeaway of one try: what set it off (short names) and the excuse, in quotes. */
export function tryDanger(t: StoryTry): string[] {
  const moment = [cap(fitOwn("where", t.where.own)), ...t.where.ids.map(shortOf), ...t.feel.ids.map((id) => labelOf("feel", id))].filter(Boolean)
  const said = [fitOwn("think", t.think.own), ...t.think.ids.filter((id) => id !== "none").map((id) => labelOf("think", id))].filter(Boolean)
  return [...moment.slice(0, 1), ...said.slice(0, 1).map((x) => "\u201c" + cap(x) + "\u201d")]
}

/** How a try ended, in his words: "I was ... I told myself "..." Then ..." (only the parts he gave). */
export function trySentence(t: StoryTry): string {
  const w = [blankWords("where", t.where), t.feel.ids.length || t.feel.own.trim() ? blankWords("feel", t.feel) : ""].filter(Boolean).join(", ")
  const th = blankWords("think", t.think)
  const none = !th && t.think.ids.includes("none")
  const af = blankWords("after", t.after)
  return [w ? `I was ${w}.` : "", th ? `I told myself \u201c${th}\u201d.` : none ? "I didn't think, I just did it." : "", af ? `Then ${af}.` : ""].filter(Boolean).join(" ")
}

/** Each try he told something about, in his order, with its own good and bad (no lines merged across tries). */
export function tryLessons(s: Story): TryLesson[] {
  return s.tries.flatMap((t, i) => {
    if (!isFilledDetails(t)) return []
    const worked = [t.made.trim(), ...t.madeIds.map((id) => labelOf("made", id))].filter(Boolean)
    const sentence = trySentence(t)
    const tag = [`Try ${i + 1}`, t.age !== null ? `At ${t.age}` : "", fmtDays(t.days)].filter(Boolean).join(" · ")
    return [{ index: i, tag, worked, back: sentence ? [sentence] : [], danger: tryDanger(t), sentence }]
  })
}

/** What came back in more than one try: the moment or the excuse, with the tries (1-based) that named it. */
export function repeats(s: Story): { text: string; tries: number[] }[] {
  const l = learned(s)
  const rows = [
    ...l.where.map((r) => ({ text: r.id ? shortOf(r.id) : cap(r.text), tries: r.tries })),
    ...l.feel.map((r) => ({ text: r.text, tries: r.tries })),
    ...l.think.map((r) => ({ text: "\u201c" + cap(r.text) + "\u201d", tries: r.tries })),
  ]
  return rows.filter((r) => r.tries.length > 1).map((r) => ({ text: r.text, tries: r.tries.map((i) => i + 1) }))
}

/** One line the plan can use. */
export interface PlanItem extends Line {
  /** made: what to do ("keep none at home"); null when the option has no plan words or he typed it */
  then: string | null
  /** where, feel, think: the plan's "if ..." words ("I'm home alone"); null when he typed it */
  iff: string | null
  /** where, feel, think: the plan's suggestion list that fits it; null when he typed it */
  pool: string | null
}

/**
 * What the If-then plan reads. Everything is a short line with the tries that named it (1 = the first try):
 *   helped  what made him able to stop: things he did (`then` says what to do in the plan), and his own words
 *   where   where he was when he started again (`iff`: "I'm home alone")
 *   feel    how he felt ("I'm stressed")
 *   think   what he told himself ("I think \"just one\"")
 * Most repeated first. Empty lists when there is no story.
 */
export interface StoryForPlan {
  tries: number
  longestDays: number | null
  helped: PlanItem[]
  where: PlanItem[]
  feel: PlanItem[]
  think: PlanItem[]
}

export function storyForPlan(s: Story): StoryForPlan {
  const l = learned(s)
  const lift = (list: ListName, rows: Line[]): PlanItem[] =>
    rows.map((r) => {
      const o = r.id ? optionOf(list, r.id) : null
      return {
        ...r,
        tries: r.tries.map((i) => i + 1),
        then: list === "made" && o?.then ? o.then : null,
        iff: list !== "made" && o?.iff ? o.iff : null,
        pool: list !== "made" && o?.pool ? o.pool : null,
      }
    })
  const days = s.tries.map((t) => t.days).filter((d): d is number => d !== null)
  return {
    tries: s.tries.filter(isFilled).length,
    longestDays: days.length ? Math.max(...days) : null,
    helped: lift("made", l.worked),
    where: lift("where", l.where),
    feel: lift("feel", l.feel),
    think: lift("think", l.think),
  }
}
