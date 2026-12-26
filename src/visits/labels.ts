/**
 * PLAIN NAMES FOR WHAT THE COUNT STORES: screen keys ("ans:cope"), tool ids ("beliefs") and actions ("save:phone").
 * The quit page sends keys only (never its words, which can hold what a visitor typed); the dashboard names them
 * here, from the page's own data files. A key with no name shows as itself, so nothing is ever hidden.
 */

import helps from "@/src/quit/page/data/helps.json"
import others from "@/src/quit/page/data/others.json"
import v3 from "@/src/quit/page/data/v3.json"

/** Tool ids and names, as on the quit page's map (src/quit/page/js/20-screens.js, GROUPS). */
export const TOOL_NAMES: Record<string, string> = {
  beliefs: "Beliefs",
  past: "Your story",
  how: "How people quit",
  ifthen: "If-then plan",
  swaps: "Your swaps",
  weight: "Give your decision weight",
  symptoms: "What you'll feel, and when",
  date: "Your decision and quit date",
  day1: "Start day 1",
  record: "Your record",
  sos: "Craving now?",
  lesson: "Today's lesson",
  checkin: "Daily check-in",
  slip: "Had a slip?",
  identity: "Who you are now",
  coach: "Talk to a coach",
}

/** The first screens, before any tool, in the order a visitor meets them. */
export const START_SCREENS: [string, string][] = [
  ["pick", "Pick your habit"],
  ["how", "Which kind (vape, pouches, …)"],
  ["why", "Why you want to quit"],
  ["qamt", "How much you use"],
  ["qcost", "What it costs"],
  ["menu", "The map"],
]

const BASE: Record<string, string> = {
  ...Object.fromEntries(START_SCREENS),
  bintro: "Beliefs: start",
  bgot: "Beliefs: what you got",
  bdone: "Beliefs: done",
  bno: "Beliefs: the ones you don't believe",
  amount: "How much you use",
  hub: "Your day",
  checkin: "Check-in",
  checkinpm: "Check-in, evening",
  coach: "Coach",
  coachabout: "Coach: about",
  coachapply: "Coach: apply",
  coachfaq: "Coach: questions",
  coachget: "Coach: what you get",
  coachhow: "Coach: how it works",
  cost: "What it costs you",
  day1: "Start day 1",
  decide: "Your decision",
  feel: "What you'll feel",
  hope: "How people quit",
  lesson: "Today's lesson",
  linea: "Your story: line A",
  lineb: "Your story: line B",
  linec: "Your story: line C",
  others: "Other beliefs",
  own8: "Your own belief",
  pick7: "Pick your habit",
  prep: "Until day 1",
  slip: "Had a slip?",
  slipdone: "Had a slip: done",
  sos: "Craving now?",
  sosmore: "Craving now: more",
  story: "Your story",
  swaps: "Your swaps",
  swthen: "Your swaps: then",
  tried: "Tried before?",
  tries: "Your past tries",
  wcards: "Decision weight: cards",
  wslip: "Decision weight: if you slip",
  ifmoments: "If-then: your moments",
  ifthen: "If-then plan",
}

const GROUP_NAMES = Object.fromEntries(helps.groups.map((g) => [g.id.toLowerCase(), g.name]))
const CARD_NAMES = Object.fromEntries(helps.cards.map((c) => [c.id.toLowerCase(), c.y]))
const OGROUP_NAMES = Object.fromEntries(v3.ogroups.map((g) => [g.id.toLowerCase(), g.name]))
const OTHER_NAMES = Object.fromEntries(others.beliefs.map((b) => [b.id.toLowerCase(), b.says]))

/** A screen key as a person reads it. */
export function screenName(place: string): string {
  const [base = "", arg = ""] = place.split(":")
  if (base === "g") return `Beliefs: ${GROUP_NAMES[arg] ?? arg}`
  if (base === "ans") return arg === "own" ? "Answer: your own belief" : `Answer: "${CARD_NAMES[arg] ?? arg}"`
  if (base === "og") return `Other beliefs: ${OGROUP_NAMES[arg] ?? arg}`
  if (base === "oans") return `Answer: "${OTHER_NAMES[arg] ?? arg}"`
  const name = BASE[base]
  if (!name) return place
  return arg ? `${name} (${arg})` : name
}

export function toolName(id: string): string {
  return TOOL_NAMES[id] ?? id
}

/** An action as a person reads it. */
export function actionName(what: string): string {
  const [kind = "", arg = ""] = what.split(":")
  if (kind === "done") return `Finished ${toolName(arg)}`
  if (kind === "sos") return arg === "shelf" ? "Craving now: back to tools" : `Craving now: ${arg}`
  if (what === "save:offered") return "Was offered to save"
  if (what === "save:opened") return "Opened Save"
  if (what === "save:phone") return "Kept answers on phone"
  if (what === "save:signup") return "Made an account"
  if (what === "book:emailed") return "Got the book by email"
  if (what === "coach:sent") return "Applied for coaching"
  return what
}
