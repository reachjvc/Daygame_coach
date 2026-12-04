/**
 * HOW MANY QUESTIONS AN AREA ASKS IN "YOUR 10s" (his note of 2026-12-04, point 6).
 *
 * His words: "let values come later on, so users dont get bogged down too early on, as well as look at the questions
 * that come in [Your 10s], and see if they are all necessary, while still staying true to the stefan james framework
 * ... It could be that 3 instead of 4 questions is enough."
 *
 * Today the second part of an area sheet asks four things: why it matters, the values it asks for, who you are when it
 * is handled, and what might stop you. Stefan James' own unit per area is "my vision ... my purpose ... and then my
 * goals" (Rw2qaMltFcY): the 10, the why, then goals. His "I am" lines and the values a 10 needs are his too, but he
 * names them as separate work; "what might stop you" is not his (labels.md rows 128-131). The two shorter choices keep
 * the 10, the why and the "I am" line here, and move the rest later:
 *   q4: all four, as today;
 *   q3: why, who you are, what might stop you; values wait for the Values step;
 *   q2: why and who you are; values wait for the Values step, and what might stop you is asked on each goal
 *       ("What could stop you?", already on every goal card).
 * Nothing is deleted: a box that is not asked keeps whatever was written in it, and the whole sheet shows it again on q4.
 * The choice is a plan answer (`AREA_QUESTIONS_KEY`); `/plan` and the Old version always ask all four.
 */

import type { NsPlan } from "@/src/goals/types"
import { AREA_QUESTIONS_KEY } from "@/src/goals/planSteps/planFacts"
import * as ns from "@/src/goals/northStarService"

export type AreaQuestionsId = "q4" | "q3" | "q2"
export type AreaQuestion = "why" | "values" | "who" | "stops"

export const AREA_QUESTION_NAMES: Record<AreaQuestion, string> = {
  why: "Why it matters",
  values: "Its values",
  who: "Who you are in it",
  stops: "What might stop you",
}

export const AREA_QUESTION_SETS: readonly { id: AreaQuestionsId; label: string; asks: AreaQuestion[]; later: string }[] = [
  { id: "q4", label: "4 questions", asks: ["why", "values", "who", "stops"], later: "As today." },
  { id: "q3", label: "3 questions", asks: ["why", "who", "stops"], later: "Values come later, on the Values step." },
  { id: "q2", label: "2 questions", asks: ["why", "who"], later: "Values come later, on the Values step. What might stop you is asked on each goal." },
]
export const DEFAULT_AREA_QUESTIONS: AreaQuestionsId = "q4"

export function areaQuestionsOfPlan(plan: Pick<NsPlan, "answers">): AreaQuestionsId {
  const raw = plan.answers[AREA_QUESTIONS_KEY]?.trim()
  return AREA_QUESTION_SETS.some((s) => s.id === raw) ? (raw as AreaQuestionsId) : DEFAULT_AREA_QUESTIONS
}

/** The questions a set asks. */
export const asksOf = (id: AreaQuestionsId): AreaQuestion[] => (AREA_QUESTION_SETS.find((s) => s.id === id) ?? AREA_QUESTION_SETS[0]).asks

export const withAreaQuestions = (plan: NsPlan, id: AreaQuestionsId): NsPlan => ns.setAnswer(plan, AREA_QUESTIONS_KEY, id)
