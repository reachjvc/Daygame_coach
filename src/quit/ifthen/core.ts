/**
 * THE IF-THEN PLAN ("things to do instead"), the logic: what moments it offers, what it offers to do there, what it keeps.
 *
 * The live tool is `public/quit-tool.html`. This file is plain logic with no page code, so the page bundles it
 * (`scripts/quit/inject-ifthen.mjs`) and the unit tests call the same functions. The screen itself is `page.js`.
 *
 * WHAT THE SCREEN IS
 * One risky moment at a time (tabs). Under "If <moment>, then I..." sit the things he picked to do instead, and a line
 * that says 2 to 5 of them is great. He picks from tiles: "Worked before" (what helped him in Your story AND fits this
 * moment), "For this moment" (good lines for the exact moment, every addiction: `momentLines`; a smoker's researched
 * lines come first), six kinds of things to do (`insteads.json`), and "Your own" (up to 140 letters a line).
 * Every addiction gets moments, not only smokers, and every moment gets lines.
 *
 * WHAT GOT HIM STARTED IS NOT WHAT TO DO IN A MOMENT (his note, 21 Dec: "parents trip" showed under "If I'm at a party")
 * What he did once, before or to start (a trip, getting it out of the house, blocking apps: `SETUP_IDS`) stays in his story
 * (the strip on top) and is never offered as a thing to do. What he did in the moment (told someone, a walk, a gum) is
 * offered only at the moments it fits (`helpedFor`: tags of the action meet the tags of the moment).
 *
 * WHERE THE MOMENTS COME FROM (`planMoments`)
 * The screen before ("Which moments will be hardest in your first weeks?", every addiction) decides them. On top it shows
 * what his past tries point to, from Your story (`storyForPlan`, src/quit/story/core.ts: where he was, how he felt, what he
 * told himself), said looking ahead (`forward`: "that i deserved it" is "I deserve it", and the same words typed twice,
 * or typed and tapped, are one moment: `sameKey`); under it the moments people quitting his addiction expect
 * (`expectedFor`); then a box for his own. Each ticked one is a tab here: first his story's, then what he expects, then his own.
 * Every moment of his story is listed there; the 6 told most often (most tries first) start ticked, he ticks any more himself.
 * A moment of a story told later is shown the same way. Typed lines get short names of whole words (`shortName`).
 * Before he has used that screen (or when he unticked everything): the older way (`momentsFor`): smokers' moments from the
 * old "When do you use it?" screen, then what pulled him back (at most 4), then defaults for his addiction up to 3.
 *
 * WHAT IT KEEPS
 * In the page's main answers (`qf4`), next to the old one-pick-per-moment answers (`it`), which are left as they are:
 *
 *   it2 = { <addiction>: { picks: { <momentId>: string[] }, own: string[], old: string[] } }
 *
 * `picks` holds the words he chose, as text (at most 12 per moment). `own` holds what he typed (at most 30, 140 letters
 * each); a typed line is picked at once and stays on offer for his other moments. `old` notes which old answers were
 * carried over already. Nothing read back is trusted (`cleanPlan`).
 * The old answers (`it["m-<moment>"]` from the old plan screen, `it["s-<moment>"]` from the slip screen, smokers only)
 * are carried over once each, when the moment is shown (`seedFromOld`); a slip later adds its line the same way.
 */
import type { PlanItem, StoryForPlan } from "../story/core"
import { fmtDays } from "../story/core"
import options from "../story/options.json"
import insteads from "./insteads.json"

export const MAX_PICKS = 12
export const MAX_OWN = 30
/** a line he types for his plan (his ask, 21 Dec: "then I will tell the people at the party that I will not be ..." ran out at 60) */
export const MAX_TEXT = 140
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
 * low, anxious, lonely, alone-home, hands, after-work, late-night, social, out (outside, away from home), waking, sleep, angry, tired, after-food, celebrating.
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
  /** the longer words on the screen where he picks his moments ("A party or night out") */
  label: string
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
  label: string
  iff: string
  tags: string[]
}

/* The ids of the smoker's moments (coffee, drinks, work-break, others-smoking, driving) are the ones the old "When do you
   use it?" screen kept, so his picks and our lines for each moment (`D.live.momentSwaps`) still find them. */
const SEEDS: Record<string, Seed> = {
  stress: { tab: "Stressed", label: "A stressful day", iff: "I'm stressed", tags: ["stress", "anxious"] },
  bored: { tab: "Bored", label: "Being bored", iff: "I'm bored", tags: ["bored"] },
  lonely: { tab: "Lonely", label: "Feeling lonely", iff: "I feel lonely", tags: ["lonely"] },
  low: { tab: "Feeling down", label: "Feeling down", iff: "I feel down", tags: ["low", "anxious"] },
  "late-night": { tab: "Late at night", label: "Late at night", iff: "it's late at night", tags: ["late-night", "sleep"] },
  sleep: { tab: "Can't sleep", label: "When I can't sleep", iff: "I can't sleep", tags: ["sleep", "late-night"] },
  waking: { tab: "Waking up", label: "Right after waking up", iff: "I've just woken up", tags: ["waking"] },
  "after-work": { tab: "After work", label: "Getting home from work", iff: "I get home from work", tags: ["after-work", "stress", "routine"] },
  "after-food": { tab: "After a meal", label: "After a meal", iff: "I've just eaten", tags: ["after-food", "routine"] },
  social: { tab: "With friends", label: "A party, or friends who do it", iff: "I'm out with friends", tags: ["party", "social", "out"] },
  "alone-home": { tab: "Alone at home", label: "Alone at home", iff: "I'm alone at home", tags: ["alone-home", "bored"] },
  celebrating: { tab: "Celebrating", label: "Celebrating something", iff: "I'm celebrating", tags: ["celebrating"] },
  payday: { tab: "Payday", label: "Payday", iff: "it's payday", tags: ["celebrating"] },
  coffee: { tab: "With coffee", label: "With a coffee", iff: "I'm having a coffee", tags: ["routine", "waking"] },
  drinks: { tab: "Drinking", label: "Having a drink", iff: "I'm drinking", tags: ["social"] },
  "work-break": { tab: "Work break", label: "A work break", iff: "I'm on a work break", tags: ["routine", "stress"] },
  "others-smoking": { tab: "Around smokers", label: "Around people who smoke or vape", iff: "I'm around people who smoke or vape", tags: ["social"] },
  driving: { tab: "In the car", label: "In the car", iff: "I'm in the car", tags: ["routine", "hands"] },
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

/** The moments people quitting each addiction expect to be hard in the first weeks, the likeliest first (6 each, so the screen fits a small phone). */
const EXPECTED_IDS: Record<string, string[]> = {
  nicotine: ["others-smoking", "drinks", "stress", "coffee", "after-food", "work-break"],
  weed: ["bored", "alone-home", "sleep", "social", "stress", "low"],
  alcohol: ["after-work", "social", "stress", "celebrating", "alone-home", "low"],
  porn: ["late-night", "alone-home", "bored", "stress", "low", "lonely"],
  phone: ["waking", "late-night", "bored", "alone-home", "stress", "lonely"],
  gambling: ["payday", "bored", "low", "celebrating", "stress", "alone-home"],
  gaming: ["after-work", "bored", "low", "lonely", "late-night", "stress"],
  other: ["stress", "bored", "lonely", "low", "late-night", "alone-home"],
}

/** The moments to tick under "Others you might expect" for an addiction. */
export function expectedFor(add: string): Moment[] {
  return (EXPECTED_IDS[add] ?? EXPECTED_IDS.other).map((id) => seedMoment(id, "chosen"))
}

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
  return { id, tab, label: SEEDS[id]?.label ?? tab, iff, tags: NICOTINE_TAGS[id] ?? [], from: "chosen", tries: [] }
}

/* the moments of his story: a tapped line of Your story is a moment with short words and the research tags that fit it */
interface StoryMoment {
  key: string
  tab: string
  tags: string[]
}
const STORY_MOMENTS: Record<string, StoryMoment> = {
  "where:alone": { key: "alone-home", tab: "Home alone", tags: ["alone-home", "bored"] },
  "where:night": { key: "social", tab: "Night out", tags: ["party", "social", "out"] },
  "where:friends": { key: "social", tab: "Friends doing it", tags: ["social"] },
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
  "where:scroll": { key: "scrolling", tab: "Scrolling", tags: ["bored", "craving"] },
  "where:inbed": { key: "late-night", tab: "In bed, on my phone", tags: ["late-night", "sleep"] },
  "where:asked": { key: "asked", tab: "Friends ask", tags: ["social"] },
  "where:newgame": { key: "newgame", tab: "A new game", tags: ["craving", "bored"] },
  "where:ping": { key: "ping", tab: "Notifications", tags: ["craving"] },
  /* where the feelings went when they were folded into "I was ___" (22 Dec): the same moments as the old feelings */
  "where:bored": { key: "bored", tab: "Bored", tags: ["bored"] },
  "where:stressday": { key: "stress", tab: "Stressed", tags: ["stress", "anxious"] },
  "where:lowlone": { key: "low", tab: "Low or lonely", tags: ["low", "lonely", "anxious"] },
  "where:celebr": { key: "celebrating", tab: "Celebrating", tags: ["celebrating"] },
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

const STOP = new Set(["and", "or", "but", "the", "a", "an", "of", "to", "for", "with", "in", "on", "at", "my", "so", "when", "that", "because", "i", "was", "is", "every", "each", "all", "from", "by", "as", "if", "it", "his", "her", "our", "your", "some", "this"])

/**
 * A short name for a line he typed, made of whole words only (never cut in the middle of a word, no "..."): the first part
 * of the sentence, up to a comma, a dash or an "and", then whole words up to `max` letters. "Restless, couldn't sleep" stays
 * whole; "Holiday with my parents for 3 weeks, there was none there" becomes "Holiday with my parents".
 */
export function shortName(raw: string, max = 26): string {
  let t = raw.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim().replace(/[.!?\s]+$/, "")
  if (t.length > max) {
    const m = t.match(/^(.{6,}?)(?:[;:\u2014\u2013]|,| - | because | but | and | so | when )/i)
    if (m) t = m[1].trim()
  }
  if (t.length > max) {
    const words = t.split(" ")
    let out = words[0]
    for (const w of words.slice(1)) {
      if (`${out} ${w}`.length > max) break
      out += ` ${w}`
    }
    const rest = out.split(" ")
    while (rest.length > 1 && STOP.has(rest[rest.length - 1].toLowerCase())) rest.pop()
    t = rest.join(" ")
  }
  return t.replace(/[,;:\s]+$/, "")
}

/** The research tags a line he typed seems to be about ("awake in bed at 2am" is sleep and late at night), so what fits it can come first. */
const TAG_WORDS: [RegExp, string[]][] = [
  [/\b(bed|sleep\w*|asleep|insomnia|awake|restless|midnight|[0-9]{1,2} ?(am|a\.m\.))\b/i, ["sleep", "late-night"]],
  [/\b(night|late)\b/i, ["late-night"]],
  [/\b(bored|boring|nothing to do|idle)\b/i, ["bored"]],
  [/\b(alone|on my own|at home|home alone)\b/i, ["alone-home"]],
  [/\b(stress\w*|pressure|deadline|boss|tense|overwhelm\w*)\b/i, ["stress", "anxious"]],
  [/\b(work|office|shift)\b/i, ["after-work", "stress"]],
  [/\b(lonel\w*|isolat\w*)\b/i, ["lonely"]],
  [/\b(sad|down|low|depress\w*|anxi\w*|worr\w*|fail\w*|ashamed)\b/i, ["low", "anxious"]],
  [/\b(angry|anger|argu\w*|fight|fought|furious)\b/i, ["angry", "stress"]],
  [/\b(tired|exhaust\w*|hungry)\b/i, ["tired"]],
  [/\b(part(y|ies)|night out|club)\b/i, ["party", "social", "out"]],
  [/\b(friends?|mates?|pub|bar|out with|social)\b/i, ["social", "out"]],
  [/\b(celebrat\w*|payday|won|win|good mood|reward\w*)\b/i, ["celebrating"]],
  [/\b(wak(e|ing)|woke|morning)\b/i, ["waking"]],
  [/\b(crav\w*|urge)\b/i, ["craving"]],
]
export function inferTags(text: string): string[] {
  const out: string[] = []
  for (const [re, tags] of TAG_WORDS) if (re.test(text)) for (const t of tags) if (!out.includes(t)) out.push(t)
  return out
}

/* ---------- the same moment, said once, and looking forward (his ask, 21 Dec) ---------- */

/** Words that say nothing about the moment, left out when two lines are compared. */
const SAME_STOP = new Set([...STOP, "am", "are", "be", "been", "being", "is", "that", "there", "then"])

/**
 * A line of his past, said in the present: "that i deserved it" becomes "I deserve it". The page asks about the weeks
 * ahead, so a line pulled in from his tries must not read like a past event.
 */
export function forward(raw: string): string {
  const t = raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\bi(?=\b|['\u2019])/g, "I")
    .replace(/^(that|because|when)\s+/i, "")
    .replace(/\bdeserved\b/gi, "deserve")
    .replace(/\bwas\b/gi, "am")
    .replace(/\bwere\b/gi, "are")
    .replace(/\bfelt\b/gi, "feel")
    .replace(/\bneeded\b/gi, "need")
    .replace(/\bwanted\b/gi, "want")
    .replace(/\bcouldn't\b/gi, "can't")
    .replace(/\bdidn't\b/gi, "don't")
  return t
}

/** What two lines must share to be one moment: the same whole words, in any order, with the filler left out. */
export function sameKey(raw: string): string {
  const words = forward(raw)
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(" ")
    .filter((w) => w && !SAME_STOP.has(w))
  return [...new Set(words)].sort().join(" ")
}

/* `moment`: how the plan names a place he tapped ("A party or night out"), since its label fits "I was ___" ("at a party or night out") */
const optionOfList = (list: string, id: string): { label: string; iff?: string; moment?: string } | undefined =>
  (options as unknown as Record<string, { id: string; label: string; iff?: string; moment?: string }[]>)[list]?.find((o) => o.id === id)

/** The moment of Your story's lists that a line he typed says too ("that i deserved it" is "I deserve it"), or null. */
const KNOWN_BY_WORDS = new Map<string, string>()
for (const k of Object.keys(STORY_MOMENTS)) {
  const [l, id] = k.split(":")
  for (const text of [optionOfList(l, id)?.label ?? "", optionOfList(l, id)?.moment ?? "", STORY_MOMENTS[k].tab.replace(/[\u201c\u201d]/g, "")]) {
    const w = sameKey(text)
    if (w && !KNOWN_BY_WORDS.has(w)) KNOWN_BY_WORDS.set(w, k)
  }
}
export const knownByWords = (text: string): string | null => KNOWN_BY_WORDS.get(sameKey(text)) ?? null

/** What the screen says for a line of his story that read like the past ("Friends were using"): the moment, looking ahead. */
const AHEAD: Record<string, string> = {
  "where:friends": "Friends who use",
  "where:offered": "Being offered some",
  "where:drink": "Having a drink first",
  "where:near": "It being right there",
  "where:cue": "Something that sets me off",
  "think:control": "\u201cI\u2019ve got this beaten\u201d",
}

function storyMoment(list: "where" | "feel" | "think", it: PlanItem): Moment | null {
  const text = forward(it.text.trim())
  if (!text) return null
  /* a line he typed that means one of the tapped lines (even from another list) is that moment */
  const lk = it.id ? `${list}:${it.id}` : knownByWords(text)
  const known = lk ? STORY_MOMENTS[lk] : undefined
  if (known && lk) {
    const [kl, kid] = lk.split(":")
    const opt = optionOfList(kl, kid)
    const iff = it.id ? (it.iff ?? OWN_IFF[list](text)) : (opt?.iff ?? OWN_IFF[list](text))
    const label = AHEAD[lk] ?? (kl === "think" ? known.tab : capital(opt?.moment ?? opt?.label ?? text))
    return { id: known.key, tab: known.tab, label, iff, tags: known.tags, from: "story", tries: it.tries }
  }
  const tags = it.pool ? (POOL_TAGS[it.pool] ?? []) : inferTags(text)
  const iff = it.iff ?? OWN_IFF[list](text)
  const name = list === "think" ? `\u201c${shortName(text, 22)}\u201d` : capital(shortName(text))
  /* the key is made of the words, so the same moment typed twice (or in two lists) is one moment */
  return { id: `s-${slug(sameKey(text) || text)}`, tab: name, label: name, iff, tags, from: "story", tries: it.tries }
}

/**
 * What pulled him back, as moments, the one that came up in most tries first. Several lines that mean one moment are one
 * moment. Tied ones come from places, feelings and thoughts in turn, so what he told himself is not always last.
 */
export function storyMoments(fp: StoryForPlan | null): Moment[] {
  if (!fp) return []
  const rows: Moment[] = []
  const lists = (["where", "feel", "think"] as const).map((l) => fp[l].map((it) => ({ l, it })))
  const turns: { l: "where" | "feel" | "think"; it: PlanItem }[] = []
  for (let i = 0; lists.some((x) => i < x.length); i++) for (const x of lists) if (i < x.length) turns.push(x[i])
  for (const { l, it } of turns) {
    const m = storyMoment(l, it)
    if (!m) continue
    const same = rows.find((r) => r.id === m.id)
    if (same) {
      same.tries = [...new Set([...same.tries, ...m.tries])].sort((a, b) => a - b)
      same.tags = [...new Set([...same.tags, ...m.tags])]
    } else rows.push(m)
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

/* ---------- the screen before: which moments will be hardest ---------- */

export const MAX_HARD_OWN = 4
export const MAX_HARD_TEXT = 60

/**
 * What that screen keeps, per addiction, in the page's main answers (`qf4`) as `hard`:
 *   hard = { <addiction>: { picks: string[], own: string[], offered: string[] } }
 * `picks`: the moment ids he ticked. `own`: moments he typed (each is ticked while it is there). `offered`: the ids of his
 * story's moments that the screen has shown him already; one not in it yet counts as ticked.
 */
export interface HardBox {
  picks: string[]
  own: string[]
  offered: string[]
}

export function cleanHard(x: unknown): HardBox {
  const box: HardBox = { picks: [], own: [], offered: [] }
  if (typeof x !== "object" || x === null || Array.isArray(x)) return box
  const r = x as Record<string, unknown>
  const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((i): i is string => typeof i === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(i)))].slice(0, 40) : [])
  box.picks = ids(r.picks)
  box.offered = ids(r.offered)
  box.own = lines(r.own, MAX_HARD_OWN, MAX_HARD_TEXT)
  return box
}

/** True once he has used the screen: something ticked, typed or seen there. */
export const hardUsed = (h: HardBox): boolean => h.picks.length > 0 || h.own.length > 0 || h.offered.length > 0

/** How many of his story's moments are ticked at first: the ones that came up in most tries (his ask, 21 Dec: "it does not highlight everything"). The plan fits 6 tabs on a small phone; he ticks any more himself. */
export const STORY_TICKED = 6

/** His story's moments, all of them, each with whether it is ticked (the first few that he has not seen yet are). */
export function storyRows(h: HardBox, fp: StoryForPlan | null): { m: Moment; on: boolean }[] {
  return storyMoments(fp).map((m, i) => ({ m, on: h.picks.includes(m.id) || (!h.offered.includes(m.id) && i < STORY_TICKED) }))
}

/** The expected moments for his addiction that his story does not already name, each with whether it is ticked. */
export function expectedRows(add: string, h: HardBox, fp: StoryForPlan | null): { m: Moment; on: boolean }[] {
  const told = new Set(storyMoments(fp).map((m) => m.id))
  return expectedFor(add)
    .filter((m) => !told.has(m.id))
    .map((m) => ({ m, on: h.picks.includes(m.id) }))
}

/** The screen has shown his story's moments: the first few new ones are kept as ticked, the others as not ticked, so a tick or an untick from now on stays. */
export function markOffered(h: HardBox, fp: StoryForPlan | null): void {
  storyMoments(fp).forEach((m, i) => {
    if (h.offered.includes(m.id)) return
    h.offered.push(m.id)
    if (i < STORY_TICKED && !h.picks.includes(m.id)) h.picks.push(m.id)
  })
}

/** Ticks or unticks a moment. */
export function toggleHard(h: HardBox, id: string): void {
  h.picks = h.picks.includes(id) ? h.picks.filter((x) => x !== id) : [...h.picks, id]
}

/** Adds a moment he typed; returns the words kept ("" when nothing was added). */
export function addHardOwn(h: HardBox, typed: string): string {
  const t = cleanText(typed, MAX_HARD_TEXT)
  if (!t || h.own.length >= MAX_HARD_OWN || h.own.some((x) => x.toLowerCase() === t.toLowerCase())) return ""
  h.own.push(t)
  return t
}

export function removeHardOwn(h: HardBox, text: string): void {
  h.own = h.own.filter((x) => x !== text)
}

/** A moment he typed on that screen: his words after the "If" ("a friend lights up" becomes "If a friend lights up"). */
export function ownMoment(text: string): Moment {
  const t = text.trim()
  const iff = /^I\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1)
  const name = capital(shortName(t))
  return { id: `o-${slug(t)}`, tab: name, label: name, iff, tags: inferTags(t), from: "chosen", tries: [] }
}

/**
 * The tabs of the plan: what that screen decided (his story's ticked moments, then the expected ones he ticked, then his
 * own). Before he used it, or when nothing is ticked: the older way (`momentsFor`), with `legacy` (the smoker's old picks).
 */
export function planMoments(add: string, h: HardBox, fp: StoryForPlan | null, legacy: Moment[] = []): Moment[] {
  if (!hardUsed(h)) return momentsFor(add, legacy, fp)
  const out: Moment[] = storyRows(h, fp).filter((r) => r.on).map((r) => r.m)
  const known = new Set(out.map((m) => m.id))
  for (const id of h.picks) {
    if (known.has(id) || !SEEDS[id]) continue
    known.add(id)
    out.push(seedMoment(id, "chosen"))
  }
  for (const t of h.own) {
    const m = ownMoment(t)
    if (!known.has(m.id)) out.push(m)
    known.add(m.id)
  }
  return out.length ? out : momentsFor(add, [], fp)
}

/** The smoker's ticks on the old "When do you use it?" screen, as ticks of the new one (only ids it knows). */
export function hardFromOld(old: unknown): HardBox {
  const h = cleanHard(null)
  if (Array.isArray(old)) h.picks = old.filter((id): id is string => typeof id === "string" && !!SEEDS[id]).slice(0, 12)
  return h
}

/* ---------- what the screen offers to do ---------- */

export type TileId = "helped" | "fit" | KindId | "own"

export interface Tile {
  id: TileId
  name: string
  items: string[]
}

interface MadeOption {
  id: string
  fits: "all" | string[]
  then?: string
}
const MADE = (options as unknown as { made: MadeOption[] }).made

/**
 * What he wrote about how he made it last, read for things to DO: words that name one of the plan's actions (the id is a
 * row of Your story's "made" list, whose `then` is the action). "Charged my phone in the kitchen and ran every morning"
 * gives "put my phone in another room" and "go for a walk or a run". His words are never offered as an action themselves.
 */
export const ACTION_WORDS: [RegExp, string][] = [
  [/\b(gym|run|ran|running|jog\w*|walk\w*|workout\w*|exercis\w*|sport|swim\w*|cycl\w*|bike|hik\w*|lifting|yoga|boxing)\b/i, "exercise"],
  [/\b(told|telling|confided|talked to|texted|girlfriend|boyfriend|wife|husband|sponsor|therap\w*|counsel\w*|accountab\w*)\b/i, "told"],
  [/\b(threw|thrown|got rid|flushed|binned|emptied|poured|cleared out|destroyed|gave away)\b/i, "rid"],
  [/\b(charg\w+ (my )?phone|phone (in|out of)|another room|out of the bedroom)\b/i, "bedroom"],
  [/\b(decided|made up my mind|promised|vowed)\b/i, "decided"],
  [/\b(fed up|sick of|had enough)\b/i, "fedup"],
  [/\b(avoid\w*|stayed away|stay away|different route)\b/i, "avoid"],
  [/\b(app|tracker|counter|streak)\b/i, "app"],
  [/\b(trip|holiday|vacation|abroad|travel\w*)\b/i, "trip"],
  [/\b(patch\w*|gum|lozenges?)\b/i, "nrt"],
  [/\b(alcohol[- ]free|non[- ]alcoholic|mocktails?)\b/i, "af"],
]

/** The plan's action of a "made" row, if it has one and fits his addiction. */
const actionOf = (id: string, add: string): string | null => {
  const o = MADE.find((x) => x.id === id)
  return o?.then && (o.fits === "all" || (!!add && o.fits.includes(add))) ? o.then : null
}

/**
 * What got him started is not what to do when a moment hits (his note, 21 Dec: "parents trip" made him able to START, and it
 * showed under "If I am at a party, then I..."). These are things he did BEFORE or once: a trip, getting it out of the house,
 * deleting a number, blocking apps. They are in his story (the strip on top), but never offered as a thing to do in a moment.
 */
export const SETUP_IDS: readonly string[] = ["trip", "rid", "dealer", "blocker", "deleted", "selfex"]

/**
 * Things that helped him before, as things to DO in a moment, ready to tap: the plan words of what he tapped ("Text someone who
 * knows"), and the actions his own words name (see ACTION_WORDS). His words themselves are the reminder at the top of the screen
 * (`storyGlance`), not something to tap. Things he did once to get started (`SETUP_IDS`) are left out. Most repeated first, each once.
 */
export function helpedItems(fp: StoryForPlan | null, add = ""): string[] {
  const out: string[] = []
  const put = (raw: string | null) => {
    const text = raw ? cleanText(capital(raw.replace(/[.\s]+$/, "")), MAX_TEXT) : ""
    if (text && !out.some((x) => x.toLowerCase() === text.toLowerCase())) out.push(text)
  }
  for (const it of fp?.helped ?? []) {
    if (!it.own) {
      if (!it.id || !SETUP_IDS.includes(it.id)) put(it.then)
    } else for (const [re, id] of ACTION_WORDS) if (re.test(it.text) && !SETUP_IDS.includes(id)) put(actionOf(id, add))
  }
  return out
}

/** What each action of "Worked before" is good for: the research moment tags it fits ("*": any moment). */
export const ACTION_TAGS: Record<string, string[]> = {
  "remind myself I've decided": ["*", "craving", "celebrating"],
  "read what I was fed up with": ["*", "craving", "low"],
  "text someone who knows": ["lonely", "late-night", "alone-home", "low", "sleep", "craving", "stress", "social", "angry", "anxious"],
  "use a gum or lozenge": ["craving", "routine", "after-food", "hands", "stress", "bored", "after-work"],
  "order an alcohol-free drink": ["social", "after-work", "celebrating", "out"],
  "put my phone in another room": ["late-night", "sleep", "waking", "alone-home", "bored"],
  "go for a walk or a run": ["stress", "after-work", "bored", "craving", "angry", "low", "anxious", "out", "routine", "tired"],
  "open this app and look at my days": ["*"],
  "go somewhere else": ["social", "routine", "craving", "bored", "alone-home", "out"],
}

/**
 * What worked for him that fits THIS moment (his ask, 21 Dec: every suggestion must fit the moment): the ones whose tags
 * meet the moment's, best fit first, the others dropped. A moment with no tags (one he typed) keeps them all.
 */
export function helpedFor(helped: string[], moment: Moment | null): string[] {
  if (!moment || !moment.tags.length) return helped
  const tags = moment.tags
  const score = (t: string) => {
    const a = Object.entries(ACTION_TAGS).find(([k]) => k.toLowerCase() === t.toLowerCase())?.[1]
    if (!a) return 1
    return a.filter((x) => tags.includes(x)).length * 2 + (a.includes("*") ? 1 : 0)
  }
  return helped
    .map((t, i) => ({ t, i, s: score(t) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.t)
}

/* ---------- lines for each moment, for every addiction (his ask, 21 Dec) ---------- */

/** What "using it" is for each addiction, as it reads after "not": "tell them I'm not vaping". */
export function usingWord(add: string, prods: readonly string[] = []): string {
  if (add === "nicotine") {
    const smoke = prods.some((p) => p === "cigarettes" || p === "roll" || p === "cigar")
    const vape = prods.includes("vape")
    if (smoke && !vape) return "smoking"
    if (vape && !smoke) return "vaping"
    return "using nicotine"
  }
  return { weed: "using weed", alcohol: "drinking", porn: "watching porn", phone: "scrolling", gambling: "gambling", gaming: "gaming" }[add] ?? "doing it"
}

/**
 * Good lines to start from, for the exact moment, whatever he is quitting. `{ing}` becomes `usingWord`. They are plain
 * habits of a plan that works (tell someone, leave, wait out the urge, a drink in hand), not a claim from a study.
 * Moments with their own lines first (the party: "tell the people there that I'm not vaping"), then lines for each tag
 * of the moment, then a few for any craving.
 */
const BY_MOMENT: Record<string, string[]> = {
  drinks: ["switch to water or a soft drink", "tell whoever I'm with that I'm not {ing}", "step outside for five minutes"],
  "others-smoking": ["tell them I'm not {ing} and ask them not to offer", "stay inside, or move away while they do", "get a drink or a snack in my hand"],
  "t-one": ["say to myself: one leads to the next, so no", "wait ten minutes before I decide anything", "text someone who knows I'm quitting"],
  "t-deserve": ["reward myself with something else I like, today", "wait ten minutes before I decide anything", "read why I'm quitting"],
  "t-blown": ["remember one slip is not the end: carry on right away", "text someone who knows I'm quitting", "go for a ten-minute walk"],
  "t-notbad": ["read what it did to me last time", "wait ten minutes before I decide anything", "text someone who knows I'm quitting"],
  "t-monday": ["start now, not Monday: do one small thing instead", "wait ten minutes before I decide anything", "text someone who knows I'm quitting"],
  "t-noone": ["tell someone, so somebody knows", "put on a show or music and move to another room", "wait ten minutes before I decide anything"],
  "t-control": ["remind myself I decided, and why", "wait ten minutes before I decide anything", "text someone who knows I'm quitting"],
  away: ["tell whoever I'm with that I'm not {ing}", "plan one thing to do instead before I go", "tell one person there what I'm doing"],
  payday: ["put some money aside first thing", "treat myself to something else", "text someone who knows I'm quitting"],
  fight: ["walk away for ten minutes before I decide anything", "breathe slowly, five times", "text someone I trust instead"],
  near: ["move it out of sight, or leave the room", "ask whoever is there to put it away", "wait ten minutes before I decide anything"],
  cue: ["look away and close it, or leave the room", "name it out loud: that's a trigger, not an order", "do something with my hands for ten minutes"],
  scrolling: ["close the app and put the phone in another room", "block or mute whatever set me off", "do something with my hands for ten minutes"],
  asked: ["tell them I'm not playing, and suggest something else to do", "mute the group chat for tonight", "call a friend, not the game chat"],
  newgame: ["don't download it tonight: wait a week", "mute the news about it", "text someone who knows I'm quitting"],
  ping: ["turn that notification off for good", "leave the phone in another room for an hour", "wait ten minutes before I look"],
  winloss: ["wait a day before I decide anything", "text someone who knows I'm quitting", "go for a walk to clear my head"],
}

const BY_TAG: Record<string, string[]> = {
  party: ["tell the people there that I'm not {ing} tonight", "keep a soft drink in my hand", "step outside for five minutes when it gets hard", "leave early if it gets too hard"],
  stress: ["breathe slowly, five times", "go for a ten-minute walk", "write down what's stressing me, then close the page"],
  anxious: ["breathe in for four, out for six, five times", "name what I'm worried about, out loud or on paper"],
  bored: ["start a small job I've been putting off", "call or text a friend", "go outside for a short walk"],
  lonely: ["text or call someone, even for five minutes", "go somewhere with people around", "tell someone how I feel"],
  low: ["text someone who gets it", "go for a short walk in daylight", "eat or drink something, then decide"],
  "late-night": ["go to bed now, with my phone in another room", "put on a show or music and do something with my hands", "drink water and wait ten minutes"],
  sleep: ["get up, dim the light and read something dull", "do a slow breathing round in bed", "keep my phone out of arm's reach of the bed"],
  waking: ["get up and drink a glass of water first", "do five minutes of movement before anything else", "keep my phone out of reach until I'm up"],
  "after-work": ["change clothes and take a ten-minute walk first", "make something good to eat instead", "call someone on the way home"],
  "after-food": ["get up from the table and clear my plate", "brush my teeth or have a mint", "walk around the block"],
  "alone-home": ["put on music or a show, and make something to eat", "go out for a walk or to a shop", "text someone and say I'm having a hard moment"],
  craving: ["wait ten minutes: the urge rises and fades", "drink a glass of water, slowly", "tell someone I'm having a craving", "read why I'm quitting"],
  angry: ["walk it off for ten minutes", "breathe out slowly, ten times", "say it to someone instead"],
  tired: ["eat something and drink water", "rest for twenty minutes, then decide", "step outside for fresh air"],
  celebrating: ["celebrate with a really good meal", "tell someone I'm celebrating without {ing}", "raise a glass of something without alcohol"],
  social: ["tell the people with me that I'm not {ing}", "keep a soft drink in my hand"],
  out: ["step outside for five minutes", "tell the people with me that I'm not {ing}"],
  routine: ["do the same thing in a different way or place", "keep my hands busy with something else"],
  hands: ["keep something else in my hands: a pen, a ball, a cup", "do a small job with my hands"],
}

/** Lines only some addictions need ("order an alcohol-free drink"), by moment tag. */
const BY_ADD: Record<string, Record<string, string[]>> = {
  alcohol: { social: ["order an alcohol-free drink, first round"], "after-work": ["order or make an alcohol-free drink"], celebrating: ["raise an alcohol-free toast"], "alone-home": ["keep no alcohol in the house"] },
  weed: { "late-night": ["do a slow breathing round, then sleep"], sleep: ["try a warm shower and a boring podcast"], social: ["tell them I'm taking a break from weed"] },
  nicotine: { craving: ["chew gum or sip water through a straw", "do ten slow breaths: the urge passes in about five minutes"], social: ["stay with the ones who are not using"] },
  porn: { "late-night": ["close the screen and leave the room", "charge my phone outside the bedroom"], "alone-home": ["leave the room where the screen is", "do a short workout"], bored: ["log off and go out for a walk"] },
  phone: { waking: ["leave the phone charging outside the bedroom"], bored: ["put the phone in another room for an hour"], "late-night": ["switch to a paper book, phone out of the room"] },
  gambling: { payday: ["move the money to savings before I spend a thing", "ask someone else to hold my cards for the day"], bored: ["block the sites before the moment hits"], winloss: ["close the app and tell someone"] },
  gaming: { bored: ["go outside or meet a friend instead of logging on"], "late-night": ["turn the console off at a set time"], lonely: ["call a friend, not the game chat"] },
}

/**
 * The lines for one moment: the moment's own, then the addiction's, then one set per tag of the moment, then any craving's,
 * up to `max`. Every moment gets some (a moment he typed has no tags and gets the craving lines). `{ing}` is what he is not doing.
 */
export function momentLines(add: string, moment: Moment | null, prods: readonly string[] = [], max = 7): string[] {
  const tags = moment?.tags ?? []
  const raw: string[] = [...(moment ? (BY_MOMENT[moment.id] ?? []) : [])]
  for (const t of tags) raw.push(...(BY_ADD[add]?.[t] ?? []), ...(BY_TAG[t] ?? []))
  raw.push(...(BY_TAG.craving ?? []))
  const ing = usingWord(add, prods)
  const out: string[] = []
  for (const r of raw) {
    const t = cleanText(capital(r.replace("{ing}", ing)), MAX_TEXT)
    if (t && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t)
    if (out.length >= max) break
  }
  return out
}

/** "For this moment": the researched lines a smoker has for it (`swaps`), then the lines every addiction has (`momentLines`), 8 at most. */
export function fitLines(add: string, moment: Moment | null, prods: readonly string[] = [], swaps: readonly string[] = []): string[] {
  const out: string[] = []
  for (const t of [...swaps.map((x) => cleanText(x.replace(/\.$/, ""), MAX_TEXT)), ...momentLines(add, moment, prods)]) {
    if (t && out.length < 8 && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t)
  }
  return out
}

/** The tiles for one moment, in order: what worked before and fits it, lines for this moment, the kinds, his own. */
export function tilesFor(o: { add: string; moment: Moment | null; helped: string[]; fit: string[]; own: string[]; ownIn?: Record<string, string>; noSmoke: boolean }): Tile[] {
  const tags = o.moment?.tags ?? []
  const hits = (x: Instead) => x.m.filter((t) => tags.includes(t)).length
  const keep = (t: string) => !(o.noSmoke && /smok|cigar|\bpipe\b|\bbong\b/i.test(t))
  const kinds: Tile[] = bunchesFor(o.add)
    .map((g) => ({
      id: g.id,
      name: g.name,
      items: g.items
        .filter((x) => keep(x.t))
        .sort((a, b) => hits(b) - hits(a) || b.n - a.n)
        .slice(0, 8)
        .map((x) => cleanText(x.t, MAX_TEXT)),
    }))
    .filter((g) => g.items.length >= 3)
    /* what he typed under this kind himself stands with it, last */
    .map((g) => ({ ...g, items: [...g.items, ...o.own.filter((t) => o.ownIn?.[t.toLowerCase()] === g.id && !g.items.some((x) => x.toLowerCase() === t.toLowerCase()))] }))
  const tiles: Tile[] = []
  const worked = helpedFor(o.helped, o.moment).filter(keep)
  if (worked.length) tiles.push({ id: "helped", name: "Worked before", items: worked })
  const fit = o.fit.map((t) => cleanText(t.replace(/\.$/, ""), MAX_TEXT)).filter(keep)
  if (fit.length) tiles.push({ id: "fit", name: "For this moment", items: fit })
  return [...tiles, ...kinds, { id: "own", name: "Your own", items: o.own }]
}

/* ---------- what it keeps ---------- */

export interface PlanBox {
  picks: Record<string, string[]>
  own: string[]
  /** the old answers already carried over, each as "<key>|<text>" */
  old: string[]
  /** the kind he typed a line under ("hands", "move"), by the line in small letters; absent when there is none */
  ownIn?: Record<string, string>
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
  const at = r.ownIn
  if (typeof at === "object" && at !== null && !Array.isArray(at)) {
    const kept = box.own.map((t) => [t.toLowerCase(), (at as Record<string, unknown>)[t.toLowerCase()]] as const).filter((e): e is [string, string] => typeof e[1] === "string" && /^[a-z]{1,20}$/.test(e[1]))
    if (kept.length) box.ownIn = Object.fromEntries(kept)
  }
  const p = r.picks
  if (typeof p === "object" && p !== null && !Array.isArray(p)) {
    for (const id of Object.keys(p).slice(0, 40)) {
      if (id !== "__proto__" && /^[A-Za-z0-9_-]{1,40}$/.test(id)) box.picks[id] = lines((p as Record<string, unknown>)[id], MAX_PICKS, MAX_TEXT)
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
    const text = cleanText(it[key], MAX_TEXT)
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
  const t = cleanText(text, MAX_TEXT)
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
export function addOwn(box: PlanBox, momentId: string, typed: string, kind?: string): string {
  const t = cleanText(typed)
  if (!t) return ""
  const same = box.own.find((x) => x.toLowerCase() === t.toLowerCase())
  if (!same && box.own.length >= MAX_OWN) return ""
  const kept = same ?? t
  if (!same) box.own.push(kept)
  if (kind) box.ownIn = { ...box.ownIn, [kept.toLowerCase()]: kind }
  const list = (box.picks[momentId] = box.picks[momentId] ?? [])
  if (!list.some((x) => x.toLowerCase() === kept.toLowerCase()) && list.length < MAX_PICKS) list.unshift(kept)
  return kept
}

/** Delete one of his own lines everywhere. */
export function removeOwn(box: PlanBox, text: string): void {
  const same = (x: string) => x.toLowerCase() === text.toLowerCase()
  box.own = box.own.filter((x) => !same(x))
  if (box.ownIn) delete box.ownIn[text.toLowerCase()]
  for (const id of Object.keys(box.picks)) box.picks[id] = box.picks[id].filter((x) => !same(x))
}

/** The line under the picks. 2 to 5 is the sweet spot; more is allowed but said to be harder to remember. */
export function meter(n: number): { text: string; good: boolean } {
  if (n > GOOD_MAX) return { text: "2-5 is easier to remember when it counts.", good: false }
  return { text: n >= GOOD_MIN ? "Having 2-5 alternatives is great. \u2713" : "Having 2-5 alternatives is great.", good: n >= GOOD_MIN }
}

/**
 * The moment Next goes to: the first one after this one that has no picks yet, then the ones before it. A moment he has
 * already been shown is not pushed on him again, so he can leave one empty. Null when there is none: the plan is done.
 */
export function nextMoment<T extends { id: string }>(box: PlanBox, ms: T[], at: number, shown: ReadonlySet<string>): T | null {
  return [...ms.slice(at + 1), ...ms.slice(0, at)].find((m) => !picksOf(box, m.id).length && !shown.has(m.id)) ?? null
}

/* ---------- his story, in one glance ---------- */

export interface StoryGlance {
  tries: number
  /** "2 weeks", "" when he gave no lengths */
  longest: string
  /** what helped him, in his words (short, whole words), most repeated first */
  helped: string[]
  /** what pulled him back, short, most repeated first */
  back: string[]
}

/** The story in a few short words, for the strip on top of the screen (what helped him in his own words, whole words only); null when he told no try. */
export function storyGlance(fp: StoryForPlan | null): StoryGlance | null {
  if (!fp || fp.tries < 1) return null
  const helped = fp.helped.map((h) => capital(shortName(h.text))).filter(Boolean)
  const back = storyMoments(fp).map((m) => m.tab)
  return { tries: fp.tries, longest: fmtDays(fp.longestDays), helped, back }
}
