/**
 * A WHOLE PLAN AS TEXT TO READ: what "Earlier plans" shows of a plan that is over.
 *
 * Everything a person wrote is in it, under the part it belongs to; `tests/unit/goals/planReading.test.ts` checks
 * that nothing is left out. Pure.
 */
import type { NsGoal, NsPlan } from "./types"
import { JOURNAL_PROMPTS, REVIEW_PROMPTS, STAR_PROMPTS } from "./data/northStar"
import { VISION_RUNGS } from "./data/lifeMasteryWhy"
import { COMMIT_KEY, ONE_ANSWERS } from "./data/northStarStart"
import { ratingLabelsKey, SEQUENCE_KEY } from "./planSteps/planFacts"

export interface ReadingLine { label?: string; text: string; done?: boolean }
export interface ReadingSection { id: string; title: string; lines: ReadingLine[] }

const QUESTIONS = new Map<string, string>([
  ...[...STAR_PROMPTS, ...REVIEW_PROMPTS, ...JOURNAL_PROMPTS, ...VISION_RUNGS].map((p) => [p.id, p.question] as const),
  [ONE_ANSWERS.why, "Why this season"],
  [ONE_ANSWERS.cost, "What it costs"],
  [ONE_ANSWERS.identity, "Who I am"],
  [ONE_ANSWERS.values, "Values"],
  [COMMIT_KEY, "What I said yes to"],
])
/** Settings the plan keeps among its answers: which version it is on, how a rating reads, area ids. Nobody wrote them. */
const isSetting = (id: string) => id === SEQUENCE_KEY || id === ONE_ANSWERS.areas || id.startsWith(ratingLabelsKey("").replace(/labels:$/, ""))

const say = (label: string | undefined, text: string | null | undefined): ReadingLine[] => (text?.trim() ? [{ label, text: text.trim() }] : [])
const STATUS: Record<string, string> = { active: "", achieved: "Reached", paused: "Paused", dropped: "Dropped" }

function goalLines(g: NsGoal): ReadingLine[] {
  const facts = [STATUS[g.status], g.targetDate && `by ${g.targetDate}`, g.ladder && `${g.ladder.start} to ${g.ladder.target} ${g.unit}`].filter(Boolean).join(", ")
  return [
    { label: "Goal", text: facts ? `${g.title} (${facts})` : g.title, done: g.status === "achieved" },
    ...say("As a sentence", g.sentence),
    ...say("Why", g.why),
    ...say("If I don't", g.painWhy),
    ...g.reasonsList.flatMap((r) => say("Reason", r)),
    ...say("How it will feel", g.feeling),
    ...g.checkpoints.flatMap((c) => [{ label: "Step", text: c.title, done: c.done }, ...say("Celebrate with", c.celebration)]),
    ...g.habits.flatMap((h) => say("Habit", h.title)),
    ...say("Reward", g.reward),
    ...say("Stake", g.stake),
    ...g.obstacles.flatMap((o) => [...say("In the way", o.what), ...say("What I do then", o.counter)]),
    ...g.beliefs.flatMap((b) => [...say("Old belief", b.old), ...say("Evidence", b.evidence), ...say("New belief", b.replacement)]),
    ...say("Values", g.values.join(", ")),
  ]
}

export function readPlan(plan: NsPlan): ReadingSection[] {
  const out: ReadingSection[] = []
  const add = (id: string, title: string, lines: ReadingLine[]) => { if (lines.length > 0) out.push({ id, title, lines }) }
  const area = (id: string | null) => plan.areas.find((a) => a.id === id)?.label

  add("star", "North star", [
    ...say(undefined, plan.northStar),
    ...Object.entries(plan.rungs).flatMap(([id, text]) => say(QUESTIONS.get(id), text)),
    ...Object.entries(plan.answers).filter(([id]) => !isSetting(id) && id !== ONE_ANSWERS.why).flatMap(([id, text]) => say(QUESTIONS.get(id), text)),
    ...plan.pastNorthStars.flatMap((p) => [...say(`Until ${p.endedOn}`, p.text), ...Object.values(p.answers).flatMap((a) => say("Then", a))]),
  ])
  add("season", "Season", [
    ...say(plan.season?.endsOn ? `Until ${plan.season.endsOn}` : undefined, plan.season?.sentence),
    ...say("Why", plan.answers[ONE_ANSWERS.why]),
    ...say("Areas", plan.seasonAreaIds.map(area).filter(Boolean).join(", ")),
    ...plan.pastSeasons.flatMap((s) => say(`Before: ${[s.startedOn, s.endsOn].filter(Boolean).join(" to ")}`, s.sentence)),
  ])
  for (const a of plan.areas) {
    const r = plan.review[a.id]
    add(`area:${a.id}`, a.label, [
      ...(r ? [...say("A 10", r.ten), ...say("Why it matters", r.purpose), ...say("Then", r.snapshot), ...say("In the way", r.blockers), ...say("Values", r.values.join(", ")), ...say("Who I am here", r.identity)] : []),
      ...plan.goals.filter((g) => g.areaId === a.id).flatMap(goalLines),
    ])
  }
  add("goals", "Other goals", plan.goals.filter((g) => !area(g.areaId)).flatMap(goalLines))
  add("values", "Values", [...say("Live by", plan.values.join(", ")), ...say("Lived by then", plan.currentValues.join(", "))])
  add("routines", "Routines", plan.routines.filter((r) => r.steps.length > 0 || r.splitDays.length > 0).flatMap((r) => [
    { label: "Routine", text: r.label },
    ...r.steps.flatMap((s) => [...say("Step", s.title), ...say("Asks", s.asks)]),
    ...r.splitDays.flatMap((d) => say("Day", d.name)),
  ]))
  add("fields", "Daily boxes", [...plan.fields.flatMap((f) => say(undefined, f.label)), ...plan.subSteps.flatMap((s) => say("Part of a step", s.title))])
  add("experiences", "Things to do in life", plan.experiences.map((e) => ({ text: e.title, done: e.done })))
  add("reviews", "Reviews", plan.reviews.flatMap((r) => [
    ...say(`${r.periodStart} to ${r.periodEnd}: best moments`, r.magicMoments), ...say("Lessons", r.lessons), ...say("Next", r.nextOutcomes),
  ]))
  return out
}
